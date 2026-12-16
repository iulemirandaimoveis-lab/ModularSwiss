import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Pause, Play } from 'lucide-react'
import { EASE, hasWebGL } from '../lib/motion'
import { SwissCross } from './Primitives'
import { FOCUS_DEVELOPMENT } from '../data/developments'
import { ALL_MODELS, MOODS } from '../data/chalets'
import { chaletStore } from '../lib/chalet'
import { configModeStore } from '../lib/configMode'
import { HERO_ACTS, HERO_CYCLE, HERO_EXPLODE_AT, HERO_PHASES, heroExploded, heroPhaseIndex, type HeroAct } from '../lib/heroShow'
import { MOODS as MOOD_CFG } from '../three/chaletMoods'
import { isSoftwareGL } from '../three/quality'

const HeroStage = lazy(() => import('../three/HeroStage'))

const modelOf = (act: HeroAct) => ALL_MODELS.find((m) => m.id === act.model)!
const short = (name: string) => name.replace('Chalé ', '')

/** abre no Configurador exatamente o chalé em cena (Linha Chalés, Bougainville) */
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

export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion() ?? false
  // WebGL na CPU (sem GPU, VM, CI): um segundo contexto 3D rasterizado na CPU disputa a thread principal com o
  // configurador e trava cliques (auditoria Fase 0, §7.1). Ali o hero usa o render em foto, como sem WebGL.
  const [webgl] = useState(() => typeof window !== 'undefined' && hasWebGL() && !isSoftwareGL())
  const [paused, setPaused] = useState(false)
  const [inView, setInView] = useState(true)
  const [ready, setReady] = useState(false)
  const [moodOverride, setMoodOverride] = useState<HeroAct['mood'] | null>(null)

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
  const baseAct = HERO_ACTS[webgl ? cycle % HERO_ACTS.length : 0]
  const act: HeroAct = useMemo(() => (moodOverride ? { ...baseAct, mood: moodOverride } : baseAct), [baseAct, moodOverride])
  const onReady = useCallback(() => setReady(true), [])
  const model = modelOf(act)
  // sem animação, o HUD mostra o estado final (casa pronta)
  const time = animated ? t : HERO_EXPLODE_AT - 0.1
  const phase = heroPhaseIndex(time)
  const exploded = animated && heroExploded(time)
  const done = phase === HERO_PHASES.length - 1
  const progress = Math.min(1, time / HERO_PHASES[HERO_PHASES.length - 1].at)
  const week = Math.max(1, Math.round(progress * model.baseWeeks))

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const stageY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '10%'])
  const textY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '-14%'])

  const sky = MOOD_CFG[act.mood]

  return (
    <section id="top" ref={ref} className="relative overflow-hidden bg-paper swiss-grid">
      <div className="container-x relative grid min-h-[100svh] grid-cols-1 gap-6 pb-8 pt-24 md:gap-8 md:pt-32 lg:grid-cols-12 lg:grid-rows-[1fr_auto_1fr] lg:gap-x-10 lg:gap-y-0 lg:pb-10">
        {/* coluna de texto: sempre sobre fundo liso, nunca sobre o render */}
        {/* celular: título → palco → texto; desktop: texto à esquerda, palco à direita */}
        <motion.div style={{ y: textY }} className="lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:self-end">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 1 }} className="mb-5 flex items-center gap-3 md:mb-8">
            <SwissCross className="h-3 w-3" />
            <span className="eyebrow text-stone">
              Construção inteligente<span className="hidden sm:inline"> · Futuro sustentável</span>
            </span>
          </motion.div>

          <h1 className="display text-[clamp(42px,11.5vw,112px)] lg:text-[clamp(56px,5.6vw,104px)]">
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
        </motion.div>

        <motion.div
          style={{ y: textY }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 1, ease: EASE }}
          className="order-last lg:order-none lg:col-span-5 lg:col-start-1 lg:row-start-2"
        >
          <div>
            <p className="max-w-md text-pretty text-[17px] leading-relaxed text-ink/75 lg:mt-8">
              Precisão suíça, engenharia brasileira. Residências em steel frame e CLT de alto desempenho, montadas como na
              cena: peça por peça, com prazo previsível e desenho atemporal.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#configurador" className="btn-primary group">
                Configurar em 3D <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
              <a href={`#${FOCUS_DEVELOPMENT.slug}`} className="btn-ghost">Conhecer o {FOCUS_DEVELOPMENT.name}</a>
            </div>
          </div>
        </motion.div>

        {/* palco ao vivo */}
        <motion.div style={{ y: stageY }} className="flex min-h-0 flex-col gap-3 lg:col-span-7 lg:col-start-6 lg:row-span-3 lg:row-start-1">
          <motion.div
            initial={reduce ? false : { y: 40, clipPath: 'inset(10% 6% 0% 6% round 28px)' }}
            animate={{ y: 0, clipPath: 'inset(0% 0% 0% 0% round 28px)' }}
            transition={{ delay: 0.15, duration: 1.3, ease: EASE }}
            className="relative h-[48svh] min-h-[320px] overflow-hidden rounded-[24px] md:h-[60svh] md:rounded-[28px] lg:h-auto lg:min-h-[520px] lg:flex-1"
            style={{ background: `linear-gradient(to bottom, ${sky.top}, ${sky.horizon} 70%, ${sky.ground})` }}
          >
            {webgl ? (
              <Suspense fallback={<StageLoading />}>
                <HeroStage act={act} buildId={cycle} exploded={exploded} still={reduce} paused={paused} onReady={onReady} />
              </Suspense>
            ) : (
              <img
                src="/images/chales/hero-chale-2-lotes-1000.webp"
                srcSet="/images/chales/hero-chale-2-lotes-1000.webp 1009w, /images/chales/hero-chale-2-lotes.webp 2018w"
                sizes="(min-width: 1024px) 58vw, 100vw"
                alt="Chalé Modular Swiss de 2 lotes ao entardecer: volume em A com fachada de vidro, chaminé em pedra e piscina com deck"
                className="absolute inset-0 h-full w-full object-cover object-[50%_62%]"
              />
            )}

            {/* selos com fundo sólido: legíveis sobre qualquer luz da cena */}
            <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2 md:inset-x-4 md:top-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-ink/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-paper backdrop-blur">
                <span className="relative flex h-1.5 w-1.5">
                  {animated && !paused && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7FA892] opacity-75" />}
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#7FA892]" />
                </span>
                {webgl ? '3D em tempo real' : 'Render ilustrativo'}
              </span>
              {animated && (
                <AnimatePresence mode="wait">
                  {exploded && (
                    <motion.span
                      key="exp"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="rounded-full bg-paper/95 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink"
                    >
                      Vista explodida · 4 camadas
                    </motion.span>
                  )}
                </AnimatePresence>
              )}
            </div>

            {webgl && (
              <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-ink/85 p-1 backdrop-blur md:bottom-4 md:right-4">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMoodOverride(m.id === baseAct.mood ? null : m.id)}
                    aria-pressed={act.mood === m.id}
                    className={`rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors ${act.mood === m.id ? 'bg-paper text-ink' : 'text-paper/75 hover:text-paper'}`}
                  >
                    {m.name}
                  </button>
                ))}
                {animated && (
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? 'Retomar animação' : 'Pausar animação'}
                    className="grid h-7 w-7 place-items-center rounded-full text-paper/80 transition-colors hover:bg-white/10 hover:text-paper"
                  >
                    {paused ? <Play size={13} /> : <Pause size={13} />}
                  </button>
                )}
              </div>
            )}
          </motion.div>

          {/* HUD de montagem: ficha viva do chalé em cena */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.9, ease: EASE }}
            className="rounded-[22px] bg-ink p-4 text-paper md:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="Modelo em cena" className={`gap-1 rounded-full bg-white/[0.06] p-1 ${webgl ? 'flex' : 'hidden'}`}>
                {HERO_ACTS.map((a, i) => {
                  const on = a.model === act.model
                  return (
                    <button
                      key={a.model}
                      role="tab"
                      type="button"
                      aria-selected={on}
                      onClick={() => {
                        setMoodOverride(null)
                        // pula para o próximo ciclo que cai neste modelo: dispara nova montagem
                        jump(cycle + ((i - (cycle % HERO_ACTS.length) + HERO_ACTS.length) % HERO_ACTS.length || HERO_ACTS.length))
                      }}
                      className={`relative rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${on ? 'text-ink' : 'text-paper/65 hover:text-paper'}`}
                    >
                      {on && <motion.span layoutId="hero-model" className="absolute inset-0 rounded-full bg-paper" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />}
                      <span className="relative">{short(modelOf(a).name)}</span>
                    </button>
                  )
                })}
              </div>
              <a
                href="#configurador"
                onClick={() => openInConfigurator(act)}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#3B5E4F]"
              >
                Personalizar este chalé <ArrowUpRight size={15} />
              </a>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
              <div aria-live="polite" className="min-w-0">
                <p className="eyebrow !text-[10px] text-paper/55">Linha Chalés · {FOCUS_DEVELOPMENT.name} · Garanhuns</p>
                <motion.p
                    key={`${act.model}-${phase}-${exploded}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="mt-1 truncate text-lg font-semibold tracking-tight md:text-xl"
                  >
                    {exploded ? 'Sistema construtivo em 4 camadas' : done ? `${model.name} · ${model.built} m²` : `${HERO_PHASES[phase].label}: ${HERO_PHASES[phase].detail}`}
                </motion.p>
              </div>
              <div className="flex items-baseline gap-2 font-mono text-paper md:justify-end">
                <span className="text-2xl font-medium tabular-nums md:text-3xl">{String(done ? model.baseWeeks : week).padStart(2, '0')}</span>
                <span className="text-[11px] uppercase tracking-[0.14em] text-paper/55">/ {model.baseWeeks} semanas de obra</span>
              </div>
            </div>

            {/* linha do tempo: segmentos por fase */}
            <ol className="mt-4 grid grid-cols-6 gap-1.5" aria-label="Etapas da montagem">
              {HERO_PHASES.map((p, i) => {
                const next = HERO_PHASES[i + 1]?.at ?? p.at + 1
                const fill = i < phase || done ? 1 : i === phase ? Math.min(1, (time - p.at) / (next - p.at)) : 0
                return (
                  <li key={p.label} className="min-w-0">
                    <span className="block h-[3px] overflow-hidden rounded-full bg-white/12">
                      <span className="block h-full origin-left rounded-full bg-[#7FA892] transition-transform duration-150 ease-linear" style={{ transform: `scaleX(${fill})` }} />
                    </span>
                    <span className={`mt-1.5 block truncate font-mono text-[9.5px] uppercase tracking-[0.12em] transition-colors md:text-[10px] ${i <= phase ? 'text-paper' : 'text-paper/40'}`}>
                      {p.label}
                    </span>
                  </li>
                )
              })}
            </ol>
          </motion.div>
        </motion.div>

        <div className="hidden items-end justify-between self-end text-stone lg:col-span-5 lg:col-start-1 lg:row-start-3 lg:flex">
          <span className="eyebrow">
            {animated ? `Montagem acelerada · ${Math.round(HERO_CYCLE)} s na tela, ${model.baseWeeks} semanas na obra` : 'Linha Chalés · Bougainville'}
          </span>
          <ArrowDown size={16} className="animate-bounce" aria-hidden />
        </div>
      </div>
    </section>
  )
}

function StageLoading() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <span className="rounded-full bg-ink/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-paper">Preparando a montagem…</span>
    </div>
  )
}
