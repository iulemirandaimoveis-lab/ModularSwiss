import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { captureStore } from '../lib/capture'

/** registra a captura do quadro atual do canvas (JPEG, até 1600 px) para o PDF do estudo */
export function CaptureBridge({ bg }: { bg: string }) {
  const { gl, scene, camera } = useThree()
  useEffect(
    () =>
      captureStore.register(() => {
        gl.render(scene, camera)
        const src = gl.domElement
        const scale = Math.min(1, 1600 / src.width)
        const out = document.createElement('canvas')
        out.width = Math.round(src.width * scale)
        out.height = Math.round(src.height * scale)
        const ctx = out.getContext('2d')
        if (!ctx || !out.width || !out.height) return null
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, out.width, out.height)
        ctx.drawImage(src, 0, 0, out.width, out.height)
        return { data: out.toDataURL('image/jpeg', 0.86), w: out.width, h: out.height }
      }),
    [gl, scene, camera, bg],
  )
  return null
}
