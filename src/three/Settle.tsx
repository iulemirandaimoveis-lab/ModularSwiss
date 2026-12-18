import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'

/**
 * Para `frameloop="demand"` (perfil de WebGL por software): mantém quadros por `ms` depois de cada mudança
 * em `deps` e de cada interação do ponteiro no canvas, para que voos de câmera e animações por `dt`
 * cheguem ao destino; depois o palco fica parado e o main thread livre.
 */
export function Settle({ deps, ms = 3000 }: { deps: unknown[]; ms?: number }) {
  const invalidate = useThree((st) => st.invalidate)
  const el = useThree((st) => st.gl.domElement)
  const until = useRef(0)

  useEffect(() => {
    until.current = performance.now() + ms
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, invalidate, ms])

  useEffect(() => {
    const wake = () => {
      until.current = performance.now() + ms
      invalidate()
    }
    const opts = { passive: true }
    el.addEventListener('pointerdown', wake, opts)
    el.addEventListener('pointermove', wake, opts)
    el.addEventListener('wheel', wake, opts)
    window.addEventListener('pointerup', wake, opts)
    return () => {
      el.removeEventListener('pointerdown', wake)
      el.removeEventListener('pointermove', wake)
      el.removeEventListener('wheel', wake)
      window.removeEventListener('pointerup', wake)
    }
  }, [el, invalidate, ms])

  useFrame(() => {
    if (performance.now() < until.current) invalidate()
  })
  return null
}
