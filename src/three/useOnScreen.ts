import { useEffect, useState, type RefObject } from 'react'

/**
 * Pausa o loop de renderização quando o palco sai da viewport ou a aba fica oculta:
 * duas cenas com sombras 2048² a 60 fps fora da tela drenam CPU e bateria no celular.
 * O canvas continua montado (ver SceneSlot): recriar o contexto WebGL a cada passagem de
 * scroll recompila shaders e reenvia texturas, e o iOS limita contextos por página.
 */
export function useOnScreen(ref: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(() => typeof document === 'undefined' || !document.hidden)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '200px' })
    io.observe(el)
    const onVis = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [ref])
  return inView && tabVisible
}
