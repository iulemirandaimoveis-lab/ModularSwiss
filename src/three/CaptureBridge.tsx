import { useEffect } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { captureStore } from '../lib/capture'
import { isSoftwareGL } from './quality'

/** proporção de impressão (A4 retrato, imagem em faixa) */
const ASPECT = 3 / 2

/**
 * Registra a "foto" da cena para o PDF do estudo. Em vez de copiar o canvas como está na tela
 * (resolução do aparelho, enquadramento retrato no celular, DPR reduzido no perfil de software),
 * renderiza um quadro próprio: paisagem 3:2, até 2400 px, com superamostragem (renderiza maior e
 * reduz com suavização alta, o que dá antisserrilhado mesmo sem MSAA) e com o mesmo tone mapping AgX
 * que o pós-processamento aplicaria. Depois restaura tamanho, câmera e renderizador.
 */
/** `zoom` aproxima o quadro do PDF em relação à tela (cenas com margem para a interface) */
export function CaptureBridge({ bg, exposure, zoom: extra = 1 }: { bg: string; exposure: number; zoom?: number }) {
  const { gl, scene, camera, invalidate } = useThree()
  useEffect(
    () =>
      captureStore.register(() => {
        const software = isSoftwareGL()
        const outW = software ? 1400 : 2400
        const outH = Math.round(outW / ASPECT)
        const ctx3 = gl.getContext()
        const maxRb = ctx3.getParameter(ctx3.MAX_RENDERBUFFER_SIZE) as number
        const maxVp = (ctx3.getParameter(ctx3.MAX_VIEWPORT_DIMS) as Int32Array)[0]
        const limit = Math.min(maxRb, maxVp, 4096)
        const ss = software ? 1 : Math.max(1, Math.min(1.5, limit / outW))
        const rw = Math.round(outW * ss)
        const rh = Math.round(outH * ss)

        // estado atual
        const size = gl.getSize(new THREE.Vector2())
        const ratio = gl.getPixelRatio()
        const tone = gl.toneMapping
        const exposure = gl.toneMappingExposure
        const persp = camera instanceof THREE.PerspectiveCamera ? camera : null
        const aspect = persp?.aspect
        const zoom = persp?.zoom

        try {
          gl.setPixelRatio(1)
          gl.setSize(rw, rh, false)
          // com o compositor ativo o renderizador fica em NoToneMapping (o efeito aplica AgX)
          if (tone === THREE.NoToneMapping) {
            gl.toneMapping = THREE.AgXToneMapping
            gl.toneMappingExposure = exposure
          }
          if (persp) {
            persp.aspect = ASPECT
            // a tela reserva margem para a interface; no papel a casa pode ocupar mais o quadro
            persp.zoom = (zoom ?? 1) * extra
            persp.updateProjectionMatrix()
          }
          gl.render(scene, camera)

          const out = document.createElement('canvas')
          out.width = outW
          out.height = outH
          const ctx = out.getContext('2d')
          if (!ctx) return null
          ctx.fillStyle = bg
          ctx.fillRect(0, 0, outW, outH)
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(gl.domElement, 0, 0, rw, rh, 0, 0, outW, outH)
          return { data: out.toDataURL('image/jpeg', 0.92), w: outW, h: outH }
        } finally {
          if (persp && aspect !== undefined) {
            persp.aspect = aspect
            persp.zoom = zoom ?? 1
            persp.updateProjectionMatrix()
          }
          gl.toneMapping = tone
          gl.toneMappingExposure = exposure
          gl.setPixelRatio(ratio)
          gl.setSize(size.x, size.y, false)
          invalidate()
        }
      }),
    [gl, scene, camera, bg, exposure, extra, invalidate],
  )
  return null
}
