import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  BloomEffect, EffectComposer, EffectPass, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect,
} from 'postprocessing'
import type { N8AOPostPass } from 'n8ao'
import * as THREE from 'three'

/**
 * Pilha de pós-processamento equivalente a um Volume global (URP/Unreal):
 * AO → Bloom (HDR, só acima de 1.0) → Tonemapping ACES → Vinheta → SMAA.
 * Montada direto sobre `postprocessing`/`n8ao` para não carregar wrappers
 * e efeitos que o site não usa. Este módulo é carregado sob demanda depois do
 * primeiro frame, e o AO (≈100 kB gz) só é baixado no perfil de alta qualidade.
 */
export default function PostFX({
  ao, bloom, threshold, vignette,
}: { ao: boolean; bloom: number; threshold: number; vignette: number }) {
  const { gl, scene, camera, size } = useThree()

  const fx = useMemo(() => {
    const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 })
    const render = new RenderPass(scene, camera)
    const bloomFx = new BloomEffect({ mipmapBlur: true, luminanceThreshold: threshold, luminanceSmoothing: 0.15, intensity: bloom })
    const vignetteFx = new VignetteEffect({ offset: 0.32, darkness: vignette })
    const toneFx = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })
    const pass = new EffectPass(camera, bloomFx, toneFx, vignetteFx, new SMAAEffect())

    composer.addPass(render)
    composer.addPass(pass)
    return { composer, bloomFx, vignetteFx }
    // parâmetros de efeito são atualizados abaixo, sem recriar a pilha
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera])

  // o tonemapping passa a ser do pós-processamento; restaura ao desmontar
  useEffect(() => {
    const prev = gl.toneMapping
    gl.toneMapping = THREE.NoToneMapping
    return () => {
      gl.toneMapping = prev
      fx.composer.dispose()
    }
  }, [gl, fx])
  useEffect(() => fx.composer.setSize(size.width, size.height), [fx, size])

  // AO: baixado e inserido só quando o perfil de qualidade permite
  useEffect(() => {
    if (!ao) return
    let pass: N8AOPostPass | null = null
    let cancelled = false
    import('n8ao').then(({ N8AOPostPass }) => {
      if (cancelled) return
      pass = new N8AOPostPass(scene, camera, size.width, size.height)
      pass.configuration.aoRadius = 1.2
      pass.configuration.distanceFalloff = 0.6
      pass.configuration.intensity = 2.2
      pass.configuration.color = new THREE.Color('#1A1D1F')
      pass.setQualityMode('Medium')
      fx.composer.addPass(pass, 1)
      fx.composer.setSize(size.width, size.height)
    })
    return () => {
      cancelled = true
      if (pass) {
        fx.composer.removePass(pass)
        pass.dispose()
      }
    }
    // tamanho é tratado pelo setSize do composer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fx, ao, scene, camera])

  useFrame((_, dt) => {
    // transição suave entre ambiências (equivalente ao blend de Volume)
    const b = fx.bloomFx
    b.intensity = THREE.MathUtils.damp(b.intensity, bloom, 5, dt)
    b.luminanceMaterial.threshold = THREE.MathUtils.damp(b.luminanceMaterial.threshold, threshold, 5, dt)
    const v = fx.vignetteFx
    v.darkness = THREE.MathUtils.damp(v.darkness, vignette, 5, dt)
    fx.composer.render(dt)
  }, 1) // prioridade > 0: este passe assume a renderização do frame

  return null
}
