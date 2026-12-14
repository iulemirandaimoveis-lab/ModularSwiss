import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Minus, Plus, RotateCcw, ArrowUpRight, Info } from 'lucide-react'
import SceneSlot from './SceneSlot'
import { SectionLabel, SplitTitle } from './Primitives'
import { FINISHES, MODULE_DEPTH, MODULE_TYPES } from '../data/content'
import { configStore, estimate, useConfig } from '../lib/configurator'
import { compactBrl } from '../lib/site'

/*
 * Leis de UX aplicadas neste componente:
 * - Fitts: todo alvo de toque ≥ 44 px (steppers, toggle, redefinir).
 * - Hick / Miller: decisão dividida em 3 etapas numeradas, com no máximo 5 opções cada.
 * - Goal-gradient: etapas 01→02→03 e CTA final com o resumo do projeto.
 * - Doherty: métricas atualizam em < 400 ms e são anunciadas (aria-live).
 * - Von Restorff / posição serial: investimento destacado e lido primeiro.
 * - Região comum / proximidade: resultado fica sempre visível (palco fixo no desktop,
 *   barra-resumo no mobile) enquanto o usuário ajusta os controles.
 * - Tesler / prevenção de erro: opção indisponível explica por quê; estado inválido é corrigido.
 */
export default function Configurator() {
  const config = useConfig()
  const e = estimate(config)
  const upperDisabled = config.counts.suite + config.counts.studio === 0
  const range = `${compactBrl(e.low)} – ${compactBrl(e.high)}`

  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const ctaRef = useRef<HTMLAnchorElement>(null)
  const showBar = useSummaryBar(sectionRef, stageRef, ctaRef)

  return (
    <section id="configurador" ref={sectionRef} className="relative bg-ink text-paper swiss-grid-dark">
      <div className="container-x pt-24 md:pt-28">
        <SectionLabel n="03" dark>Configurador</SectionLabel>
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <h2 className="display text-[clamp(40px,6.5vw,104px)] lg:col-span-8">
            <SplitTitle lines={['Componha.', <span key="b" className="text-white/40">Veja em tempo real.</span>]} />
          </h2>
          <p className="max-w-sm text-white/60 lg:col-span-4">
            Adicione módulos, escolha a fachada e o número de pavimentos. A volumetria, a área e a faixa de
            investimento se atualizam instantaneamente.
          </p>
        </div>
      </div>

      <div className="container-x grid grid-cols-1 gap-6 pb-24 pt-10 md:pb-28 md:pt-12 lg:grid-cols-12 lg:items-start">
        {/* palco 3D + resultado */}
        <div
          ref={stageRef}
          className="flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-b from-ink-3 to-ink md:rounded-[28px] lg:sticky lg:top-24 lg:col-span-8"
        >
          <div className="relative h-[clamp(300px,62vw,460px)] lg:h-[clamp(460px,calc(100svh-15rem),640px)]">
            <SceneSlot scene="configurator" className="absolute inset-0" />
            <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap gap-2 md:inset-x-6 md:top-6">
              <Tag>{e.modules} módulos</Tag>
              <Tag>{config.floors === 1 ? 'Térreo' : 'Sobrado'}</Tag>
              <Tag>{e.finish.name}</Tag>
            </div>
          </div>

          <dl
            aria-live="polite"
            className="m-3 mt-0 grid grid-cols-2 gap-x-4 gap-y-4 rounded-2xl border border-white/10 bg-ink/70 p-4 backdrop-blur-md md:m-6 md:mt-0 md:grid-cols-[1.6fr_1fr_1fr] md:p-5"
          >
            <Metric label="Investimento estimado" value={range} highlight className="col-span-2 md:col-span-1" />
            <Metric label="Área construída" value={`${e.built} m²`} />
            <Metric label="Prazo estimado" value={`${e.weeks} semanas`} />
          </dl>
        </div>

        {/* controles */}
        <div className="flex min-w-0 flex-col gap-4 md:gap-6 lg:col-span-4">
          <Panel step="01" title="Módulos" action={
            <button
              type="button"
              onClick={() => configStore.reset()}
              className="eyebrow -my-2 -mr-2 flex min-h-11 items-center gap-1.5 rounded-full px-3 text-white/55 transition-colors hover:bg-white/5 hover:text-white"
            >
              <RotateCcw size={12} aria-hidden /> Redefinir
            </button>
          }>
            <ul className="divide-y divide-white/10">
              {MODULE_TYPES.map((t) => {
                const c = config.counts[t.kind]
                return (
                  <li key={t.kind} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium">{t.name}</span>
                        <span className="font-mono text-[11px] text-white/45">{t.width * MODULE_DEPTH} m²</span>
                      </div>
                      <p className="line-clamp-2 text-xs leading-snug text-white/50">{t.description}</p>
                    </div>
                    <div className="flex shrink-0 items-center rounded-full border border-white/15" role="group" aria-label={`Quantidade de ${t.name}`}>
                      <Step label={`Remover ${t.name}`} disabled={c <= t.min} onClick={() => configStore.setCount(t.kind, -1)}><Minus size={16} /></Step>
                      <span className="w-6 overflow-hidden text-center font-mono text-sm tabular-nums" aria-live="polite">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span key={c} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} transition={{ duration: 0.18 }} className="inline-block">
                            {c}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                      <Step label={`Adicionar ${t.name}`} disabled={c >= t.max} onClick={() => configStore.setCount(t.kind, 1)}><Plus size={16} /></Step>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Panel>

          <Panel step="02" title="Fachada">
            <div className="grid grid-cols-3 gap-2">
              {FINISHES.map((f) => {
                const active = config.finish === f.id
                return (
                  <button
                    type="button"
                    key={f.id}
                    aria-pressed={active}
                    onClick={() => configStore.set({ finish: f.id })}
                    className={`min-w-0 rounded-2xl border p-2.5 text-left transition-colors duration-300 sm:p-3 ${active ? 'border-accent-light bg-white/[0.06]' : 'border-white/10 hover:border-white/30'}`}
                  >
                    <span className="mb-2.5 flex h-8 overflow-hidden rounded-lg">
                      <span className="flex-[2]" style={{ background: f.swatch[0] }} />
                      <span className="flex-1" style={{ background: f.swatch[1] }} />
                    </span>
                    <span className="block truncate text-sm font-medium">{f.name}</span>
                    <span className="eyebrow block truncate !text-[9px] !tracking-[0.12em] text-white/50">{f.tier}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-white/50">{e.finish.description}</p>
          </Panel>

          <Panel step="03" title="Pavimentos">
            <div className="relative grid grid-cols-2 rounded-full border border-white/15 p-1">
              {([1, 2] as const).map((f) => (
                <button
                  type="button"
                  key={f}
                  aria-pressed={config.floors === f}
                  disabled={f === 2 && upperDisabled}
                  onClick={() => configStore.set({ floors: f })}
                  className={`relative z-10 min-h-11 rounded-full px-2 text-sm leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${config.floors === f ? 'text-ink' : 'text-white/70'}`}
                >
                  {config.floors === f && (
                    <motion.span layoutId="floors-pill" className="absolute inset-0 -z-10 rounded-full bg-paper" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />
                  )}
                  {f === 1 ? 'Térreo' : 'Sobrado com balanço'}
                </button>
              ))}
            </div>
            {upperDisabled && (
              <p className="mt-3 text-xs text-white/50">Adicione uma Suíte ou um Studio para habilitar o pavimento superior.</p>
            )}
          </Panel>

          <a ref={ctaRef} href="#contato" className="btn-primary min-h-14 justify-between">
            <span className="min-w-0">
              Receber estudo técnico deste projeto
              <span className="block text-xs font-normal text-white/70">{e.built} m² · {range}</span>
            </span>
            <ArrowUpRight size={18} className="shrink-0" aria-hidden />
          </a>
          <p className="flex gap-2 text-[11px] leading-relaxed text-white/45">
            <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
            Valores ilustrativos, sem terreno, para orientar a conversa inicial. Incluem estimativa de fundação,
            transporte e içamento; não constituem proposta comercial.
          </p>
        </div>
      </div>

      {/* barra-resumo mobile: resultado sempre visível enquanto se ajusta */}
      <AnimatePresence>
        {showBar && (
          <motion.div
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            exit={{ y: '110%' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/90 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden"
          >
            <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="eyebrow block !text-[9px] text-white/50">{e.built} m² · {e.weeks} semanas</span>
                <span className="block truncate text-base font-semibold tracking-tight">{range}</span>
              </div>
              <a href="#contato" className="btn-primary min-h-11 shrink-0 !px-4 !py-2.5">
                Estudo técnico <ArrowUpRight size={16} aria-hidden />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/** Exibe a barra quando a seção está na tela, mas o palco e o CTA não estão. */
function useSummaryBar(
  section: React.RefObject<HTMLElement | null>,
  stage: React.RefObject<HTMLElement | null>,
  cta: React.RefObject<HTMLElement | null>,
) {
  const [vis, setVis] = useState({ section: false, stage: false, cta: false })
  useEffect(() => {
    const targets = [
      ['section', section.current],
      ['stage', stage.current],
      ['cta', cta.current],
    ] as const
    const io = new IntersectionObserver((entries) => {
      setVis((v) => {
        const next = { ...v }
        for (const en of entries) {
          const key = targets.find(([, el]) => el === en.target)?.[0]
          if (key) next[key] = en.isIntersecting
        }
        return next
      })
    }, { threshold: 0 })
    targets.forEach(([, el]) => el && io.observe(el))
    return () => io.disconnect()
  }, [section, stage, cta])
  return vis.section && !vis.stage && !vis.cta
}

function Panel({ step, title, action, children }: { step: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title} className="min-w-0 rounded-[20px] border border-white/10 bg-white/[0.03] p-4 md:rounded-[24px] md:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="eyebrow flex items-center gap-2 text-white/65">
          <span className="text-accent-light" aria-hidden>{step}</span>{title}
        </span>
        {action}
      </div>
      {children}
    </div>
  )
}

function Step({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled: boolean; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-white/10 active:bg-white/15 disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="eyebrow rounded-full border border-white/15 bg-ink/60 px-3 py-1.5 !text-[10px] text-white/75 backdrop-blur">{children}</span>
}

function Metric({ label, value, highlight = false, className = '' }: { label: string; value: string; highlight?: boolean; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="eyebrow !text-[9px] text-white/50">{label}</dt>
      <dd className="mt-1">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className={`block font-semibold tracking-tight [overflow-wrap:anywhere] ${highlight ? 'text-xl text-accent-light md:text-2xl' : 'text-base md:text-xl'}`}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </dd>
    </div>
  )
}
