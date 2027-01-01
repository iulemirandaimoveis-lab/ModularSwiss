import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { useLenis } from 'lenis/react'
import { Mail, Presentation, UserRound } from 'lucide-react'
import { Logo, SwissCross } from './Primitives'
import { EASE } from '../lib/motion'
import { SITE } from '../lib/site'
import { AUDIENCE_PAGES, SECTIONS, sectionHref } from '../lib/sections'
import { presentation } from '../lib/presentation'

const LINKS = SECTIONS

/** Linha de leitura do header: o tom e a seção ativa são medidos sob ela */
const PROBE_Y = 36

export default function Nav() {
  const { scrollY, scrollYProgress } = useScroll()
  const reduce = useReducedMotion()
  const lenis = useLenis()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [tone, setTone] = useState<'light' | 'dark'>('light')
  const [active, setActive] = useState<string | null>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const firstLinkRef = useRef<HTMLAnchorElement>(null)
  /** destino escolhido no menu: só rola depois que a trava de rolagem é liberada */
  const pendingRef = useRef<string | null>(null)

  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!document.querySelector(href)) return // a seção está na home: segue o link
    e.preventDefault()
    pendingRef.current = href
    setOpen(false)
  }

  /** Header camaleão: adota o tom da seção que está por baixo dele + scrollspy */
  const measure = useCallback(() => {
    let nextTone: 'light' | 'dark' = 'light'
    document.querySelectorAll<HTMLElement>('[data-nav-tone="dark"]').forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.top <= PROBE_Y && r.bottom > PROBE_Y) nextTone = 'dark'
    })
    setTone(nextTone)

    const mid = window.innerHeight * 0.35
    let current: string | null = null
    for (const l of LINKS) {
      const el = document.querySelector(l.href)
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (r.top <= mid && r.bottom > mid) current = l.href
    }
    setActive(current)
  }, [])

  useEffect(() => {
    // primeira leitura no próximo quadro: o layout já assentou (e entra pela via de evento)
    const raf = requestAnimationFrame(measure)
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', measure)
    }
  }, [measure])

  // header sempre visível: esconder ao rolar parecia falha para quem não conhece o padrão
  useMotionValueEvent(scrollY, 'change', (y) => {
    setScrolled(y > 24)
    measure()
  })

  // Menu aberto: trava a rolagem, Esc fecha, foco entra e volta ao gatilho
  useEffect(() => {
    if (!open) return
    lenis?.stop()
    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    const t = window.setTimeout(() => firstLinkRef.current?.focus({ preventScroll: true }), 350)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    const onResize = () => { if (window.innerWidth >= 1024) setOpen(false) }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      window.clearTimeout(t)
      lenis?.start()
      document.documentElement.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      const target = pendingRef.current
      pendingRef.current = null
      if (target) {
        const el = document.querySelector<HTMLElement>(target)
        if (!el) return
        if (lenis) lenis.scrollTo(el, { offset: -72, duration: 1.4 })
        else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: 'auto' })
        history.replaceState(null, '', target)
      }
    }
  }, [open, lenis])

  const dark = open || tone === 'dark'
  const surface = open
    ? 'bg-transparent border-transparent'
    : scrolled
      ? dark
        ? 'bg-ink/90 backdrop-blur-xl backdrop-saturate-150 border-white/[0.08]'
        : 'bg-paper/90 backdrop-blur-xl backdrop-saturate-150 border-ink/[0.07]'
      : 'bg-transparent border-transparent'

  return (
    <>
      <motion.header
        className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,color] duration-500 ease-swiss ${surface} ${
          dark ? 'text-paper' : 'text-ink'
        }`}
      >
        <div className={`container-x flex items-center justify-between transition-[height] duration-500 ease-swiss ${scrolled && !open ? 'h-[60px] lg:h-[72px]' : 'h-[72px]'}`}>
          <a href={sectionHref('#top')} onClick={(e) => { if (open) go(e, '#top') }} className="rounded-md">
            <Logo dark={dark} />
            <span className="sr-only">, voltar ao início</span>
          </a>
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Principal">
            {LINKS.map((l) => {
              const isActive = active === l.href
              return (
                <a
                  key={l.href}
                  href={sectionHref(l.href)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`group relative py-1 text-[13px] transition-colors duration-300 ${
                    isActive ? (dark ? 'text-white' : 'text-ink') : dark ? 'text-white/60 hover:text-white' : 'text-ink/60 hover:text-ink'
                  }`}
                >
                  {l.label}
                  <span
                    className={`absolute -bottom-0.5 left-0 h-px transition-all duration-500 ease-swiss ${
                      dark ? 'bg-accent-light' : 'bg-accent'
                    } ${isActive ? 'w-full' : 'w-0 group-hover:w-full'}`}
                  />
                </a>
              )
            })}
          </nav>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => presentation.open()}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[13px] transition-colors duration-300 ${
                dark ? 'border-white/25 text-white hover:border-white/60' : 'border-ink/20 text-ink hover:border-ink/50'
              } ${open ? 'hidden' : ''}`}
            >
              <Presentation size={15} aria-hidden /> Apresentar
            </button>
            <a
              href="/obra/"
              className={`hidden items-center gap-2 rounded-full border px-4 py-2.5 text-[13px] transition-colors duration-300 xl:inline-flex ${
                dark ? 'border-white/20 text-white/80 hover:border-white/60 hover:text-white' : 'border-ink/15 text-ink/75 hover:border-ink/50 hover:text-ink'
              } ${open ? 'xl:hidden' : ''}`}
            >
              <UserRound size={15} /> Minha obra
            </a>
            <a
              href="#contato"
              className={`btn-primary hidden !py-2.5 !px-5 md:inline-flex ${dark ? 'hover:!bg-paper hover:!text-ink' : ''} ${open ? 'md:hidden' : ''}`}
            >
              Estudo técnico
            </a>
            <button
              ref={toggleRef}
              onClick={() => setOpen((o) => !o)}
              className={`relative grid h-11 w-11 place-items-center rounded-full border transition-colors duration-300 lg:hidden ${
                dark ? 'border-white/20 hover:border-white/50' : 'border-ink/15 hover:border-ink/40'
              }`}
              aria-label={open ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={open}
              aria-controls="menu-mobile"
            >
              {/* hambúrguer que se dobra em X */}
              <span className="relative block h-3 w-[18px]" aria-hidden>
                <span
                  className={`absolute left-0 h-[1.5px] w-full rounded-full bg-current transition-transform duration-500 ease-swiss ${
                    open ? 'top-[5.25px] rotate-45' : 'top-0'
                  }`}
                />
                <span
                  className={`absolute left-0 h-[1.5px] rounded-full bg-current transition-all duration-500 ease-swiss ${
                    open ? 'top-[5.25px] w-full -rotate-45' : 'top-[10.5px] w-2/3'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
        <motion.div
          style={{ scaleX: scrollYProgress }}
          className={`absolute inset-x-0 -bottom-px h-px origin-left transition-opacity duration-300 ${
            dark ? 'bg-accent-light' : 'bg-accent'
          } ${open ? 'opacity-0' : ''}`}
        />
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu-mobile"
            role="dialog"
            aria-label="Menu"
            initial={reduce ? { opacity: 0 } : { clipPath: 'inset(0 0 100% 0)' }}
            animate={reduce ? { opacity: 1 } : { clipPath: 'inset(0 0 0% 0)' }}
            exit={reduce ? { opacity: 0 } : { clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.65, ease: EASE }}
            className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-ink text-paper swiss-grid-dark lg:hidden"
            data-lenis-prevent
          >
            {/* sem aria-modal: o botão de fechar vive no header, fora do overlay, e precisa seguir alcançável */}
            {/* brilho verde discreto no canto — profundidade sem ruído */}
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/40 blur-3xl"
              aria-hidden
            />
            <div className="container-x relative flex min-h-full flex-col pb-[max(2rem,env(safe-area-inset-bottom))] pt-[92px]">
              <span className="eyebrow mb-2 text-white/40">Navegação</span>
              <nav className="flex flex-col" aria-label="Menu principal">
                {LINKS.map((l, i) => {
                  const isActive = active === l.href
                  return (
                    <motion.a
                      key={l.href}
                      ref={i === 0 ? firstLinkRef : undefined}
                      href={sectionHref(l.href)}
                      onClick={(e) => go(e, l.href)}
                      aria-current={isActive ? 'location' : undefined}
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.18 + i * 0.045, duration: 0.7, ease: EASE }}
                      className="group flex items-baseline justify-between gap-4 border-b border-white/10 py-[clamp(10px,2.2svh,18px)] outline-offset-[-2px]"
                    >
                      <span
                        className={`text-[clamp(28px,8.4vw,44px)] font-semibold leading-[1.05] tracking-[-0.035em] transition-[color,transform] duration-500 ease-swiss group-hover:translate-x-1.5 group-active:translate-x-1.5 ${
                          isActive ? 'text-accent-light' : 'text-white'
                        }`}
                      >
                        {l.label}
                      </span>
                    </motion.a>
                  )
                })}
              </nav>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.7, ease: EASE }}
                className="mt-auto pt-10"
              >
                <ul className="mb-5 flex flex-wrap gap-x-6">
                  {AUDIENCE_PAGES.map((p) => (
                    <li key={p.href}>
                      <a href={p.href} className="flex min-h-11 items-center text-[15px] text-white/75 hover:text-white">{p.label}</a>
                    </li>
                  ))}
                </ul>
                <a href="/obra/" className="mb-3 flex w-full items-center gap-2 rounded-full border border-white/20 px-6 py-4 text-sm text-white/80 hover:border-white/60 hover:text-white">
                  <UserRound size={16} /> Minha obra · área do cliente
                </a>
                <a
                  href="#contato"
                  onClick={(e) => go(e, '#contato')}
                  className="btn-primary w-full justify-between !py-4 hover:!bg-paper hover:!text-ink"
                >
                  Solicitar estudo técnico
                </a>
                <div className="mt-6 flex items-center justify-between gap-4 text-white/50">
                  <a href={`mailto:${SITE.email}`} className="flex min-w-0 items-center gap-2 text-sm hover:text-white">
                    <Mail size={14} className="shrink-0" />
                    <span className="truncate">{SITE.email}</span>
                  </a>
                  <span className="eyebrow flex shrink-0 items-center gap-2 text-[10px]">
                    <SwissCross className="h-2.5 w-2.5" /> Garanhuns, PE
                  </span>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
