import { motion, useReducedMotion } from 'motion/react'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Pause, Play } from 'lucide-react'
import { EASE, hasWebGL } from '../lib/motion'
import { SwissCross } from './Primitives'
import { FOCUS_DEVELOPMENT } from '../data/developments'
import { ALL_MODELS } from '../data/chalets'
import { chaletStore } from '../lib/chalet'
import { configModeStore } from '../lib/configMode'
import { HERO_ACTS, HERO_CYCLE, HERO_EXPLODE_AT, HERO_PHASES, heroExploded, heroPhaseIndex, type HeroAct } from '../lib/heroShow'
import { isSoftwareGL } from '../three/quality'

const HeroStage = lazy(() => import('../three/HeroStage'))

const modelOf = (act: HeroAct) => ALL_MODELS.find((m) => m.id === act.model)!
const short = (name: string) => name.replace('Chalé ', '')

/** abre no Configurador exatamente o chalé em cena (Linha Chalés, Bougainvillea) */
function openInConfigurator(act: HeroAct) {
  configModeStore.set('linhas')
  chaletStore.setDevelopment('bougainville')
  chaletStore.setLine('chale')
  chaletStore.setLots(modelOf(act).lots)
  chaletStore.set({ silhouette: act.silhouette, cladding: act.cladding })
  chaletStore.ui({ step: 'modelo', mood: act.mood })
}

/**
 * Relógio do show: avança só com o hero na tela, a aba visível e sem pausa.
 * `t` = segundos dentro do ciclo atual; `cycle` incrementa a cada volta e dispara nova montagem.
 */
function useShowClock(running: boolean) {
  const [state, setState] = useState({ cycle: 0, t: 0 })
  const last = useRef<number | null>(null)

  useEffect(() => {
    if (!running) {
      last.current = null
      return
    }
    const id = window.setInterval(() => {
      const now = performance.now()
      // tempo real (mesmo relógio da cena 3D); o teto só protege a volta de uma aba suspensa
      const dt = last.current === null ? 0 : Math.min(2, (now - last.current) / 1000)
      last.current = now
      setState((s) => {
        const t = s.t + dt
        return t >= HERO_CYCLE ? { cycle: s.cycle + 1, t: 0 } : { cycle: s.cycle, t }
      })
    }, 100)
    return () => window.clearInterval(id)
  }, [running])

  const jump = useCallback((cycle: number) => {
    last.current = null
    setState({ cycle, t: 0 })
  }, [])
  return { ...state, jump }
}

/** breakpoint lg do Tailwind: decide onde o palco é montado (um único canvas na página) */
function useDesktop() {
  const q = '(min-width: 1024px)'
  const [on, setOn] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const fn = () => setOn(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return on
}

/**
 * Hero: a montagem do chalé acontece sobre o próprio papel da página (sem cartão, sem céu).
 * Regra de composição: nenhum texto ou controle sobre a casa. No desktop o texto ocupa a coluna
 * esquerda e a cena a direita; no celular, título → cena → ficha → chamada, em fluxo, sem sobreposição.
 */
export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion() ?? false
  // WebGL na CPU (sem GPU, VM, CI): um segundo contexto 3D rasterizado na CPU disputa a thread principal com o
  // configurador e trava cliques (auditoria Fase 0, §7.1). Ali o hero usa o render em foto, como sem WebGL.
  const [webgl] = useState(() => typeof window !== 'undefined' && hasWebGL() && !isSoftwareGL())
  const [paused, setPaused] = useState(false)
  const [inView, setInView] = useState(true)
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const desktop = useDesktop()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const animated = webgl && !reduce
  const { cycle, t, jump } = useShowClock(animated && inView && !paused && ready)
  // sem 3D a foto é sempre o Chalé Ampliado (primeiro ato)
  const act = HERO_ACTS[webgl ? cycle % HERO_ACTS.length : 0]
  const model = modelOf(act)
  // sem animação, a ficha mostra o estado final (casa pronta)
  const time = animated ? t : HERO_EXPLODE_AT - 0.1
  const phase = heroPhaseIndex(time)
  const exploded = animated && heroExploded(time)
  const done = phase === HERO_PHASES.length - 1
  const progress = Math.min(1, time / HERO_PHASES[HERO_PHASES.length - 1].at)
  const week = Math.max(1, Math.round(progress * model.baseWeeks))

  const status = exploded
    ? { title: 'A casa por dentro', detail: 'São 4 partes: base, esqueleto, paredes e telhado.' }
    : done
      ? { title: `${model.name} · ${model.built}\u00a0m²`, detail: `${model.tagline} em ${model.lots} ${model.lots > 1 ? 'lotes' : 'lote'}. Pronta para morar.` }
      : { title: HERO_PHASES[phase].label, detail: HERO_PHASES[phase].detail }

  const stage = webgl ? (
    <Suspense fallback={<StageLoading />}>
      <HeroStage act={act} buildId={cycle} exploded={exploded} still={reduce} paused={paused} onReady={onReady} />
    </Suspense>
  ) : (
    <img
      src="/images/chales/hero-chale-2-lotes-1000.webp"
      srcSet="/images/chales/hero-chale-2-lotes-1000.webp 1009w, /images/chales/hero-chale-2-lotes.webp 2018w"
      sizes="(min-width: 1024px) 58vw, 100vw"
      alt="Chalé Modular Swiss de 2 lotes ao entardecer: volume em A com fachada de vidro, chaminé em pedra e piscina com deck"
      className="absolute inset-0 h-full w-full rounded-[24px] object-cover object-[50%_62%]"
    />
  )

  const sheet = (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.9, duration: 0.9, ease: EASE }}
      className="rounded-[22px] bg-ink p-4 text-paper md:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {webgl ? (
          <div role="tablist" aria-label="Modelo em cena" className="flex gap-1 rounded-full bg-white/[0.06] p-1">
            {HERO_ACTS.map((a, i) => {
              const on = a.model === act.model
              return (
                <button
                  key={a.model}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  onClick={() => {
                    // pula para o próximo ciclo que cai neste modelo: dispara nova montagem
                    const n = HERO_ACTS.length
                    jump(cycle + ((i - (cycle % n) + n) % n || n))
                  }}
                  className={`relative rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${on ? 'text-ink' : 'text-paper/65 hover:text-paper'}`}
                >
                  {on && <motion.span layoutId="hero-model" className="absolute inset-0 rounded-full bg-paper" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />}
                  <span className="relative">{short(modelOf(a).name)}</span>
                </button>
              )
            })}
          </div>
        ) : (
          <span className="eyebrow !text-[10px] text-paper/60">Render ilustrativo</span>
        )}
        {animated && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Retomar animação' : 'Pausar animação'}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/80 transition-colors hover:border-white/40 hover:text-paper"
          >
            <span className="relative flex h-1.5 w-1.5">
              {!paused && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-light opacity-75" />}
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent-light" />
            </span>
            {paused ? <Play size={11} /> : <Pause size={11} />}
            {paused ? 'Retomar' : '3D ao vivo'}
          </button>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        {/* altura reservada para duas linhas: o texto muda sem empurrar o layout e nunca é cortado */}
        <div aria-live="polite" className="min-h-[3.6rem] min-w-0 flex-1">
          <p key={status.title} className="hero-swap text-lg font-semibold leading-tight tracking-tight">
            {status.title}
          </p>
          <p key={status.detail} className="hero-swap mt-1 text-sm leading-snug text-paper/65">
            {status.detail}
          </p>
        </div>
        <div className="shrink-0 text-right font-mono">
          <span className="block text-3xl font-medium tabular-nums leading-none">{String(done ? model.baseWeeks : week).padStart(2, '0')}</span>
          <span className="mt-1 block text-[10px] uppercase tracking-[0.14em] text-paper/55">de {model.baseWeeks} semanas</span>
        </div>
      </div>

      {/* linha do tempo: 3 colunas no celular (rótulos inteiros), 6 a partir do tablet */}
      <ol className="mt-4 grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-6" aria-label="Etapas da montagem">
        {HERO_PHASES.map((p, i) => {
          const next = HERO_PHASES[i + 1]?.at ?? p.at + 1
          const fill = i < phase || done ? 1 : i === phase ? Math.min(1, (time - p.at) / (next - p.at)) : 0
          return (
            <li key={p.label}>
              <span className="block h-[3px] overflow-hidden rounded-full bg-white/12">
                <span className="block h-full origin-left rounded-full bg-accent-light transition-transform duration-150 ease-linear" style={{ transform: `scaleX(${fill})` }} />
              </span>
              <span className={`mt-1.5 block font-mono text-[10px] uppercase tracking-[0.08em] transition-colors ${i <= phase ? 'text-paper' : 'text-paper/40'}`}>{p.label}</span>
            </li>
          )
        })}
      </ol>

      <a
        href="#configurador"
        onClick={() => openInConfigurator(act)}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#3B5E4F] sm:w-auto"
      >
        Montar o meu {short(model.name)} <ArrowUpRight size={15} />
      </a>
    </motion.div>
  )

  return (
    <section id="top" ref={ref} className="relative overflow-hidden bg-paper swiss-grid">
      {/* desktop: a cena ocupa a metade direita, sem moldura, fundida ao papel */}
      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 1.4 }}
        className="absolute inset-y-0 left-[40%] right-0 hidden lg:block"
      >
        <div className="relative h-full w-full pt-24 [mask-image:linear-gradient(to_right,transparent,black_14%,black_92%,transparent),linear-gradient(to_bottom,transparent,black_18%,black_88%,transparent)] [mask-composite:intersect]">{desktop && (webgl ? stage : <div className="relative h-full p-10">{stage}</div>)}</div>
      </motion.div>

      <div className="container-x relative grid min-h-[100svh] grid-cols-1 pb-10 pt-24 md:pt-32 lg:grid-cols-12 lg:items-center lg:pt-28">
        <div className="flex flex-col lg:col-span-5">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 1 }} className="mb-5 flex items-center gap-3 md:mb-8">
            <SwissCross className="h-3 w-3" />
            <span className="eyebrow text-stone">
              Construção inteligente<span className="hidden sm:inline"> · Futuro sustentável</span>
            </span>
          </motion.div>

          <h1 className="display text-[clamp(42px,11.5vw,104px)] lg:text-[clamp(56px,5.4vw,96px)]">
            {[
              <>Arquitetura</>,
              <span className="text-accent">modular.</span>,
              <span className="font-light italic tracking-[-0.06em] text-ink/80">Precisão suíça.</span>,
            ].map((l, i) => (
              <span key={i} className="block overflow-hidden pb-[0.05em]">
                <motion.span
                  className="block"
                  initial={reduce ? false : { y: '110%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 1.2, ease: EASE, delay: 0.15 + i * 0.11 }}
                >
                  {l}
                </motion.span>
              </span>
            ))}
          </h1>

          {/* celular e tablet: a cena entra em fluxo logo após o título, de borda a borda */}
          <div className="relative -mx-5 mt-4 h-[38svh] min-h-[280px] [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_86%,transparent)] md:-mx-10 md:h-[52svh] lg:hidden">
            {!desktop && (webgl ? stage : <div className="absolute inset-0 px-5 md:px-10">{stage}</div>)}
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 1, ease: EASE }} className="mt-6 lg:mt-8">
            {!desktop && sheet}
            <p className="mt-6 max-w-md text-pretty text-[17px] leading-relaxed text-ink/75 lg:mt-0">
              Sua casa é feita na fábrica, em partes, e montada no seu terreno como um quebra-cabeça. Estrutura de aço que não
              enferruja e paredes que seguram o frio e o barulho. Você vê o valor estimado e o prazo antes de começar.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#configurador" className="btn-primary group">
                Monte sua casa em 3D <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
              <a href={`#${FOCUS_DEVELOPMENT.slug}`} className="btn-ghost">Conhecer o {FOCUS_DEVELOPMENT.name}</a>
            </div>
            {desktop && <div className="mt-8 max-w-xl">{sheet}</div>}
          </motion.div>
        </div>
      </div>

      <ArrowDown size={16} className="absolute bottom-6 right-5 hidden animate-bounce text-stone md:right-10 lg:block" aria-hidden />
    </section>
  )
}

function StageLoading() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <span className="eyebrow text-stone">Preparando a montagem…</span>
    </div>
  )
}
