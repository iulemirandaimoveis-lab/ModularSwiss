import { AnimatePresence, motion } from 'motion/react'
import { Minus, Plus, RotateCcw, ArrowUpRight, Info } from 'lucide-react'
import SceneSlot from './SceneSlot'
import { SectionLabel, SplitTitle } from './Primitives'
import { DECK_PRICE_PER_M2, FINISHES, MODULE_DEPTH, MODULE_TYPES, SITE_WORKS_FACTOR } from '../data/content'
import { ESTIMATE, configStore, estimate, useConfig } from '../lib/configurator'
import { brl, compactBrl } from '../lib/site'

export default function Configurator() {
  const config = useConfig()
  const e = estimate(config)
  const upperDisabled = config.counts.suite + config.counts.studio === 0

  return (
    <section id="configurador" className="relative bg-ink text-paper swiss-grid-dark">
      <div className="container-x pt-28">
        <SectionLabel n="03" dark>Configurador</SectionLabel>
        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2 className="display text-[clamp(44px,6.5vw,104px)] lg:col-span-8">
            <SplitTitle lines={['Componha.', <span key="b" className="text-white/55">Veja em tempo real.</span>]} />
          </h2>
          <p className="max-w-sm text-white/60 lg:col-span-4">
            Adicione módulos, escolha a fachada e o número de pavimentos. A volumetria, a área e a faixa de
            investimento se atualizam instantaneamente.
          </p>
        </div>
      </div>

      <div className="container-x grid gap-6 pb-28 pt-12 lg:grid-cols-12">
        {/* palco 3D */}
        <div className="relative min-h-[420px] min-w-0 overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-ink-3 to-ink lg:col-span-8 lg:min-h-[640px]">
          <SceneSlot scene="configurator" className="absolute inset-0" />
          <div className="pointer-events-none absolute left-6 top-6 flex flex-wrap gap-2">
            <Tag>{e.modules} módulos</Tag>
            <Tag>{config.floors} pav.</Tag>
            <Tag>{e.finish.name}</Tag>
          </div>
          <div className="pointer-events-none absolute bottom-6 left-6 right-6 grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-ink/70 p-4 backdrop-blur-md md:gap-4 md:p-5">
            <Metric label="Área construída" value={`${e.built} m²`} />
            <Metric label="Investimento estimado" value={`${compactBrl(e.low)} – ${compactBrl(e.high)}`} />
            <Metric label="Prazo estimado" value={`${e.weeks} semanas`} />
          </div>
        </div>

        {/* controles */}
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
          <Panel title="Módulos" action={
            <button onClick={() => configStore.loadComposition(['core', 'living', 'suite', 'suite', 'deck'])} className="eyebrow -my-2 flex items-center gap-1.5 py-2 text-white/70 hover:text-white">
              <RotateCcw size={12} /> Redefinir
            </button>
          }>
            <ul className="divide-y divide-white/10">
              {MODULE_TYPES.map((t) => {
                const c = config.counts[t.kind]
                return (
                  <li key={t.kind} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium">{t.name}</span>
                        <span className="font-mono text-[11px] text-white/55">{t.width * MODULE_DEPTH} m²</span>
                      </div>
                      <p className="truncate text-xs text-white/55" title={t.description}>{t.description}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 rounded-full border border-white/15 p-1">
                      <Step label={`Remover ${t.name}`} disabled={c <= t.min} onClick={() => configStore.setCount(t.kind, -1)}><Minus size={14} /></Step>
                      <span className="w-6 text-center font-mono text-sm tabular-nums">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span key={c} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} className="inline-block">
                            {c}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                      <Step label={`Adicionar ${t.name}`} disabled={c >= t.max} onClick={() => configStore.setCount(t.kind, 1)}><Plus size={14} /></Step>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Panel>

          <Panel title="Fachada">
            <div className="grid grid-cols-3 gap-2">
              {FINISHES.map((f) => {
                const active = config.finish === f.id
                return (
                  <button
                    key={f.id}
                    onClick={() => configStore.set({ finish: f.id })}
                    aria-pressed={active}
                    className={`rounded-2xl border p-3 text-left transition-all duration-300 ${active ? 'border-accent-light bg-white/5' : 'border-white/10 hover:border-white/30'}`}
                  >
                    <span className="mb-3 flex h-8 overflow-hidden rounded-lg">
                      <span className="flex-[2]" style={{ background: f.swatch[0] }} />
                      <span className="flex-1" style={{ background: f.swatch[1] }} />
                    </span>
                    <span className="block text-sm font-medium">{f.name}</span>
                    <span className="eyebrow block !text-[9px] text-white/55">{f.tier}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-white/55">{e.finish.description}</p>
          </Panel>

          <Panel title="Pavimentos">
            <div className="relative grid grid-cols-2 rounded-full border border-white/15 p-1">
              {([1, 2] as const).map((f) => (
                <button
                  key={f}
                  disabled={f === 2 && upperDisabled}
                  onClick={() => configStore.set({ floors: f })}
                  className={`relative z-10 rounded-full py-2.5 text-sm transition-colors disabled:opacity-30 ${config.floors === f ? 'text-ink' : 'text-white/70'}`}
                >
                  {config.floors === f && (
                    <motion.span layoutId="floors-pill" className="absolute inset-0 -z-10 rounded-full bg-paper" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />
                  )}
                  {f === 1 ? 'Térreo' : 'Sobrado com balanço'}
                </button>
              ))}
            </div>
          </Panel>

          <a href="#contato" className="btn-primary justify-between !py-4">
            Receber estudo técnico deste projeto <ArrowUpRight size={18} />
          </a>
          <p className="flex gap-2 text-[11px] leading-relaxed text-white/55">
            <Info size={14} className="mt-0.5 shrink-0" />
            Valores ilustrativos, sem terreno, para orientar a conversa inicial. Incluem estimativa de fundação,
            transporte e içamento; não constituem proposta comercial.
          </p>
          <details className="group rounded-[20px] border border-white/10 px-5 py-4 text-[12px] text-white/70 open:bg-white/[0.03]">
            <summary className="eyebrow flex cursor-pointer list-none items-center justify-between py-1 text-white/70 marker:hidden">
              Como esta estimativa é calculada
              <span className="text-base transition-transform group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <dl className="mt-3 space-y-2">
              {[
                ['Área construída', `${e.built} m² × ${brl(e.finish.pricePerM2)}/m² (${e.finish.name})`],
                ...(config.floors === 2 ? [['Sobrado', `+${pct(ESTIMATE.twoFloorFactor - 1)} sobre a área construída (estrutura do balanço)`]] : []),
                ...(e.deck ? [['Deck', `${e.deck} m² × ${brl(DECK_PRICE_PER_M2)}/m²`]] : []),
                ['Obras complementares', `+${pct(SITE_WORKS_FACTOR)} (fundação, transporte e içamento)`],
                ['Faixa', `−${pct(1 - ESTIMATE.rangeLow)} a +${pct(ESTIMATE.rangeHigh - 1)} sobre o total, conforme projeto e terreno`],
                ['Prazo', `${ESTIMATE.baseWeeks} semanas-base + montagem por módulo${config.floors === 2 ? `; +${ESTIMATE.twoFloorWeeks} semanas no sobrado` : ''}`],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[120px_1fr] gap-3 border-t border-white/10 pt-2">
                  <dt className="text-white/55">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 border-t border-white/10 pt-3 text-white/60">
              A confirmar no estudo técnico: terreno, sondagem e condições do solo, projetos legais e licenças,
              ligações às concessionárias.
            </p>
          </details>
        </div>
      </div>
    </section>
  )
}

const pct = (x: number) => `${Math.round(x * 100)}%`

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="eyebrow text-white/60">{title}</span>
        {action}
      </div>
      {children}
    </div>
  )
}

function Step({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled: boolean; label: string }) {
  return (
    <button aria-label={label} disabled={disabled} onClick={onClick} className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-white/10 disabled:opacity-25 disabled:hover:bg-transparent">
      {children}
    </button>
  )
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="eyebrow rounded-full border border-white/15 bg-ink/60 px-3 py-1.5 text-white/70 backdrop-blur">{children}</span>
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <span className="eyebrow block !text-[9px] text-white/55">{label}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mt-1 block text-[15px] font-semibold leading-tight tracking-tight md:text-xl">
          {value}
        </motion.span>
      </AnimatePresence>
    </div>
  )
}
