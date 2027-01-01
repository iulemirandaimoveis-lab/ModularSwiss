import { useCallback, useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react'
import { ArrowLeft, ArrowRight, ListOrdered, RotateCcw, X } from 'lucide-react'
import { Logo } from '../components/Primitives'
import { CHAPTERS, presentation, type ChapterId } from '../lib/presentation'
import { Opening, Places, Projects, Terrain } from './chapters'
import HouseChapter, { isHouseChapter } from './HouseChapter'
import { useWakeLock } from './useWakeLock'

/** âncoras dos componentes reutilizados da home → capítulo equivalente */
const ANCHOR: Record<string, ChapterId> = {
  '#etapa-terreno': 'terreno', '#configurador': 'casa', '#etapa-projeto': 'casa', '#colecao': 'projetos', '#contato': 'proximo',
}

/** gesto horizontal só muda de capítulo fora do 3D, do mapa, de campos e de faixas que rolam de lado */
function swipeAllowed(target: EventTarget | null) {
  let el = target instanceof Element ? target : null
  if (!el || el.closest('canvas, [role="img"], input, textarea, select, [data-no-swipe]')) return false
  for (; el && !el.hasAttribute('data-presentation'); el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return false
  }
  return true
}

export default function Presentation({ chapter }: { chapter: ChapterId }) {
  const index = CHAPTERS.findIndex((c) => c.id === chapter)
  const [list, setList] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const main = useRef<HTMLElement>(null)
  const listButton = useRef<HTMLButtonElement>(null)
  const touch = useRef<{ x: number; y: number; t: number } | null>(null)
  useWakeLock()

  const go = useCallback((i: number) => {
    setList(false)
    if (i >= 0 && i < CHAPTERS.length) presentation.go(CHAPTERS[i].id)
  }, [])

  useEffect(() => {
    main.current?.scrollTo({ top: 0 })
    main.current?.focus({ preventScroll: true })
  }, [chapter])

  // a página por trás não rola enquanto o roteiro está aberto
  useEffect(() => {
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prev
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape') {
        if (list || confirm) {
          setList(false)
          setConfirm(false)
          listButton.current?.focus()
        } else if (!document.fullscreenElement) presentation.close()
        return
      }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.closest('[role="radiogroup"], [role="tablist"]')) return
      // setas e passador de slides (PageUp/PageDown)
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(index + 1)
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, index, list, confirm])

  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0]
    touch.current = e.touches.length === 1 && swipeAllowed(e.target) ? { x: p.clientX, y: p.clientY, t: e.timeStamp } : null
  }
  const onTouchEnd = (e: TouchEvent) => {
    const s = touch.current
    touch.current = null
    if (!s) return
    const p = e.changedTouches[0]
    const dx = p.clientX - s.x
    if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(p.clientY - s.y) || e.timeStamp - s.t > 700) return
    go(index + (dx < 0 ? 1 : -1))
  }

  // links internos dos componentes reutilizados navegam pelo roteiro em vez de mudar o hash
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element).closest('a[href^="#"]')
    if (!a) return
    e.preventDefault()
    const to = ANCHOR[a.getAttribute('href')!]
    if (to) presentation.go(to)
  }

  const next = CHAPTERS[index + 1]
  return (
    <div data-presentation className="fixed inset-0 z-50 flex h-dvh flex-col bg-ink text-paper" onClick={onClick}>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-2 md:px-6">
        <Logo dark />
        <div className="flex items-center gap-2">
          {confirm ? (
            <div role="alertdialog" aria-label="Nova apresentação" className="flex items-center gap-2">
              <span className="hidden text-sm text-white/80 md:inline">Apagar terreno, projeto e dados deste cliente?</span>
              <button type="button" autoFocus onClick={() => presentation.restart()} className="min-h-12 rounded-full bg-paper px-5 text-sm font-medium text-ink">Apagar tudo</button>
              <button type="button" onClick={() => setConfirm(false)} className="min-h-12 rounded-full px-4 text-sm text-white/80">Cancelar</button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirm(true)} className="flex min-h-12 items-center gap-2 rounded-full border border-white/15 px-4 text-sm text-white/85 hover:border-white/40">
              <RotateCcw size={16} aria-hidden /> <span className="sr-only md:not-sr-only">Nova apresentação</span>
            </button>
          )}
          <button type="button" onClick={() => presentation.close()} aria-label="Sair da apresentação" className="grid h-12 w-12 place-items-center rounded-full border border-white/15 text-white/85 hover:border-white/40">
            <X size={20} />
          </button>
        </div>
      </header>

      <main
        ref={main}
        tabIndex={-1}
        aria-label={CHAPTERS[index].label}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
      >
        {chapter === 'abertura' && <Opening />}
        {chapter === 'onde' && <Places />}
        {chapter === 'terreno' && <Terrain />}
        {chapter === 'projetos' && <Projects />}
        {/* um só palco 3D para os quatro últimos capítulos: trocar de capítulo não recria o WebGL */}
        {isHouseChapter(chapter) && <HouseChapter chapter={chapter} />}
      </main>

      <footer className="relative shrink-0 border-t border-white/10 bg-ink pb-[env(safe-area-inset-bottom)]">
        {list && (
          <ol aria-label="Capítulos" className="absolute bottom-full left-1/2 mb-2 w-[min(360px,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-white/15 bg-ink-2 p-2 shadow-2xl">
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === index ? 'step' : undefined}
                  className={`flex min-h-12 w-full items-center gap-4 rounded-xl px-4 text-left ${i === index ? 'bg-paper text-ink' : 'text-white/85 hover:bg-white/10'}`}
                >
                  <span className="w-4 tabular-nums opacity-70">{i + 1}</span> {c.label}
                </button>
              </li>
            ))}
          </ol>
        )}
        <div className="grid h-1 gap-0.5" style={{ gridTemplateColumns: `repeat(${CHAPTERS.length}, 1fr)` }} aria-hidden>
          {CHAPTERS.map((c, i) => <span key={c.id} className={i <= index ? 'bg-accent-light' : 'bg-white/15'} />)}
        </div>
        <nav aria-label="Roteiro" className="flex items-center justify-between gap-2 px-3 py-2.5 md:px-6">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="flex min-h-14 min-w-14 items-center justify-center gap-2 rounded-full border border-white/15 px-4 text-white/85 disabled:opacity-35 md:px-6">
            <ArrowLeft size={20} aria-hidden /> <span className="sr-only sm:not-sr-only">Voltar</span>
          </button>
          <button
            ref={listButton}
            type="button"
            onClick={() => setList((v) => !v)}
            aria-expanded={list}
            className="flex min-h-14 min-w-0 items-center gap-3 rounded-full px-4 text-left hover:bg-white/10"
          >
            <ListOrdered size={20} className="shrink-0 text-accent-light" aria-hidden />
            <span className="min-w-0">
              <span className="block truncate font-medium">{CHAPTERS[index].label}</span>
              <span className="block text-xs text-white/65">{index + 1} de {CHAPTERS.length}<span className="sr-only">, abrir a lista de capítulos</span></span>
            </span>
          </button>
          {next ? (
            <button type="button" onClick={() => go(index + 1)} className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-paper px-5 font-medium text-ink hover:bg-white md:px-7">
              Avançar <ArrowRight size={20} aria-hidden />
            </button>
          ) : (
            <button type="button" onClick={() => presentation.close()} className="min-h-14 rounded-full bg-paper px-5 font-medium text-ink hover:bg-white md:px-7">Concluir</button>
          )}
        </nav>
      </footer>
    </div>
  )
}
