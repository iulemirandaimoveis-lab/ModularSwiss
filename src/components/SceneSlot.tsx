import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { hasWebGL } from '../lib/motion'

const ConfiguratorScene = lazy(() => import('../three/ConfiguratorScene'))
const ChaletScene = lazy(() => import('../three/ChaletScene'))

/**
 * Monta o canvas 3D quando a área se aproxima da viewport pela primeira vez e o mantém montado:
 * fora da tela a própria cena pausa o render (useOnScreen), sem destruir o contexto WebGL.
 * Oferece fallback estático sem WebGL.
 */
export default function SceneSlot({ scene, className = '' }: { scene: 'configurator' | 'chalet'; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [webgl] = useState(() => typeof window !== 'undefined' && hasWebGL())
  const still = useReducedMotion() ?? false

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let cancel = () => {}
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      cancel = afterPaint(() => setVisible(true))
    }, { rootMargin: '200px' })
    io.observe(el)
    return () => {
      io.disconnect()
      cancel()
    }
  }, [])

  const Scene = scene === 'chalet' ? ChaletScene : ConfiguratorScene

  return (
    <div ref={ref} className={className}>
      {webgl ? (
        visible && (
          <Suspense fallback={<Fallback />}>
            <Scene still={still} />
          </Suspense>
        )
      ) : (
        <Fallback />
      )}
    </div>
  )
}

/**
 * Agenda o trabalho pesado (criação do contexto WebGL e compilação de shaders) para depois que a
 * interface já foi pintada, para o toque ter resposta imediata. Devolve a função que cancela.
 */
function afterPaint(fn: () => void): () => void {
  let idle: number | undefined
  let timer: number | undefined
  const frame = requestAnimationFrame(() => {
    if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(fn, { timeout: 400 })
    else timer = window.setTimeout(fn, 60)
  })
  return () => {
    cancelAnimationFrame(frame)
    if (idle !== undefined) window.cancelIdleCallback(idle)
    if (timer !== undefined) window.clearTimeout(timer)
  }
}

function Fallback() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <svg viewBox="0 0 200 120" className="w-2/3 max-w-md opacity-70" aria-hidden>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${30 + i * 46} ${60 - i * 0})`}>
            <polygon points="0,20 40,0 80,20 40,40" fill="none" stroke="currentColor" strokeWidth="0.8" />
            <polygon points="0,20 0,50 40,70 40,40" fill="none" stroke="currentColor" strokeWidth="0.8" />
            <polygon points="40,40 40,70 80,50 80,20" fill={i === 2 ? '#B71C1C' : 'none'} fillOpacity="0.15" stroke="currentColor" strokeWidth="0.8" />
          </g>
        ))}
      </svg>
    </div>
  )
}
