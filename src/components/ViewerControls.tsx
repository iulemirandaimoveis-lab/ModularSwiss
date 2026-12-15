import { useEffect, useRef } from 'react'
import { Maximize2, Minus, Plus, X } from 'lucide-react'
import { VIEWS, useViewer, viewerStore } from '../lib/viewer'

/**
 * Controles do visualizador 3D (sobre o palco): zoom, vistas prontas e tela cheia.
 * Tela cheia é um overlay CSS (não a Fullscreen API, ausente no iPhone): o mesmo Canvas
 * apenas muda de tamanho, sem recarregar a cena.
 */
export function ViewerControls() {
  const { expanded, view } = useViewer()
  const openBtn = useRef<HTMLButtonElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const wasExpanded = useRef(false)

  // Esc fecha, a página atrás não rola e o foco vai e volta entre abrir/fechar
  useEffect(() => {
    if (!expanded) {
      if (wasExpanded.current) openBtn.current?.focus({ preventScroll: true })
      wasExpanded.current = false
      return
    }
    wasExpanded.current = true
    closeBtn.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') viewerStore.setExpanded(false)
      else if (e.key === '+' || e.key === '=') viewerStore.zoom(1)
      else if (e.key === '-') viewerStore.zoom(-1)
      else if (e.key === 'Tab') {
        // Tab circula dentro do diálogo (o fundo inerte não recebe foco, mas o navegador sairia da página)
        const dialog = closeBtn.current?.closest<HTMLElement>('[role="dialog"]')
        const items = Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') ?? []).filter(
          (el) => el.offsetParent !== null,
        )
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        const active = document.activeElement
        if (e.shiftKey && (active === first || !dialog?.contains(active))) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && (active === last || !dialog?.contains(active))) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    // diálogo modal de fato: todo o resto da página fica inerte (fora do Tab e do leitor de tela)
    const inerted: HTMLElement[] = []
    const dialog = closeBtn.current?.closest<HTMLElement>('[role="dialog"]')
    for (let el = dialog; el && el !== document.body; el = el.parentElement) {
      for (const sib of Array.from(el.parentElement?.children ?? [])) {
        if (sib !== el && sib instanceof HTMLElement && !sib.inert) {
          sib.inert = true
          inerted.push(sib)
        }
      }
    }
    return () => {
      html.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      inerted.forEach((el) => (el.inert = false))
    }
  }, [expanded])

  // ao sair do configurador (desmontagem), nunca deixa a página travada em tela cheia
  useEffect(() => () => viewerStore.setExpanded(false), [])

  const btn =
    'grid h-11 w-11 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-light'

  return (
    <>
      {/* zoom + tela cheia: canto direito, acima do painel de métricas */}
      <div
        className={`absolute right-2 z-10 flex items-center gap-0.5 rounded-full border border-white/15 bg-ink/70 p-0.5 shadow-lg backdrop-blur-md md:right-6 ${
          expanded ? 'bottom-[calc(env(safe-area-inset-bottom)+7.5rem)] md:bottom-36 md:flex-col' : 'bottom-[70px] md:bottom-6 md:flex-col'
        }`}
      >
        <button type="button" className={btn} aria-label="Aproximar câmera" title="Aproximar (+)" onClick={() => viewerStore.zoom(1)}>
          <Plus size={17} aria-hidden />
        </button>
        <button type="button" className={btn} aria-label="Afastar câmera" title="Afastar (−)" onClick={() => viewerStore.zoom(-1)}>
          <Minus size={17} aria-hidden />
        </button>
        {!expanded && (
          <>
            <span className="mx-1 h-5 w-px bg-white/15 md:mx-0 md:my-1 md:h-px md:w-5" aria-hidden />
            <button ref={openBtn} type="button" className={btn} aria-label="Ver em tela cheia" title="Tela cheia" onClick={() => viewerStore.setExpanded(true)}>
              <Maximize2 size={16} aria-hidden />
            </button>
          </>
        )}
      </div>

      {/* vistas prontas: no desktop sempre; no celular, em tela cheia */}
      <div
        role="group"
        aria-label="Vistas da casa"
        className={`no-scrollbar absolute z-10 gap-1 overflow-x-auto rounded-full border border-white/15 bg-ink/70 p-1 backdrop-blur-md ${
          expanded
            ? 'inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] mx-auto flex w-max max-w-[calc(100%-1.5rem)] md:bottom-28'
            : 'bottom-6 left-6 hidden md:flex'
        }`}
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => viewerStore.view(v.id)}
            className={`eyebrow min-h-9 shrink-0 rounded-full px-3.5 !text-[10px] transition-colors focus-visible:outline-2 focus-visible:outline-accent-light ${
              view === v.id ? 'bg-paper text-ink' : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {expanded && (
        <button
          ref={closeBtn}
          type="button"
          onClick={() => viewerStore.setExpanded(false)}
          title="Fechar (Esc)"
          aria-label="Fechar visualização 3D"
          className="absolute right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-10 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-ink/70 text-white backdrop-blur-md md:right-6 md:top-6"
        >
          <X size={18} aria-hidden />
        </button>
      )}
    </>
  )
}
