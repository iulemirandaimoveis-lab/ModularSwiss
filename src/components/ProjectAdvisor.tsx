import { useMemo, useState } from 'react'
import { Check, Minus, Plus, Sparkles } from 'lucide-react'
import { MODULE_TYPES, type ModuleKind } from '../data/content'
import { PRESETS, configStore, estimate, halfX, halfZ, useConfig, type ConfigState, type Massing } from '../lib/configurator'
import { DEFAULT_BRIEF, study, type Brief, type StudyOption } from '../lib/planner'
import { brl, compactBrl } from '../lib/site'

/*
 * Estudo de viabilidade (etapa 02): o cliente diz o que precisa; o motor testa as combinações de
 * módulos no lote real e recomenda os melhores projetos, com implantação, orçamento e prazo.
 * - Hick: o programa cabe em 6 controles; a resposta é no máximo 3 projetos, um recomendado.
 * - Tesler: a complexidade (recuos, ocupação, permeabilidade, teto) fica no motor; o cliente vê razões.
 * - Prevenção de erro: quando nada cabe, diz o porquê e o que fazer (capacidade do lote, teto mínimo).
 */

const m1 = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

const BUDGETS = [null, 900_000, 1_200_000, 1_500_000, 2_000_000, 2_500_000, 3_000_000] as const

export default function ProjectAdvisor() {
  const config = useConfig()
  const [brief, setBrief] = useState<Brief>(DEFAULT_BRIEF)
  const lot = config.lot
  const result = useMemo(() => (lot ? study(lot, { ...brief, finish: config.finish }) : null), [lot, brief, config.finish])
  const set = (p: Partial<Brief>) => setBrief((b) => ({ ...b, ...p }))

  if (!lot || !result) {
    return (
      <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
        <p className="text-sm text-white/65 lg:col-span-5">
          Escolha o terreno na etapa 1. O motor testa as combinações de módulos nele, com recuos, taxa de ocupação e área permeável, e
          recomenda os melhores projetos com orçamento e prazo. Sem terreno ainda? Comece por um programa base.
        </p>
        <ul className="grid gap-2 sm:grid-cols-3 lg:col-span-7">
          {PRESETS.map((p) => {
            const pe = estimate({ ...p.config, finish: config.finish, lot: null })
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    configStore.set({ ...p.config, finish: config.finish, lot: null })
                    scrollToStage()
                  }}
                  className="flex min-h-16 w-full flex-col justify-center rounded-2xl border border-white/15 px-4 py-3 text-left transition-colors hover:border-white/40"
                >
                  <span className="font-medium">{p.name}</span>
                  <span className="text-xs text-white/60">{pe.built} m², a partir de {compactBrl(pe.low)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* programa de necessidades */}
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-4">
        <p className="text-sm text-white/65">O que a sua família precisa?</p>
        <Stepper label="Suítes" value={brief.suites} min={1} max={6} onChange={(suites) => set({ suites })} />
        <Stepper label="Vagas cobertas" value={brief.garage} min={0} max={3} onChange={(garage) => set({ garage })} />
        <div className="grid grid-cols-3 gap-2">
          <Chip on={brief.office} onClick={() => set({ office: !brief.office })}>Home office</Chip>
          <Chip on={brief.pool} onClick={() => set({ pool: !brief.pool })}>Piscina</Chip>
          <Chip on={brief.solar} onClick={() => set({ solar: !brief.solar })}>Solar</Chip>
        </div>
        <label className="block">
          <span className="eyebrow !text-xs text-white/55">Teto de investimento na casa</span>
          <select
            value={brief.budget ?? ''}
            onChange={(e) => set({ budget: e.target.value ? Number(e.target.value) : null })}
            className="mt-1.5 min-h-11 w-full rounded-full border border-white/15 bg-ink px-4 text-sm text-white focus:border-accent-light focus:outline-none"
          >
            {BUDGETS.map((b) => (
              <option key={b ?? 'none'} value={b ?? ''}>{b ? `até ${compactBrl(b)}` : 'Sem teto definido'}</option>
            ))}
          </select>
        </label>
        <p className="text-[11px] leading-relaxed text-white/55">
          {result.capacity.suites
            ? `Este terreno comporta até ${result.capacity.suites} ${result.capacity.suites > 1 ? 'suítes' : 'suíte'}${result.capacity.garage ? ` com ${result.capacity.garage} ${result.capacity.garage > 1 ? 'vagas cobertas' : 'vaga coberta'}` : ''}. `
            : ''}
          {result.evaluated} combinações avaliadas no lote real, com o mesmo motor do 3D.
        </p>
      </div>

      {/* projetos recomendados */}
      <div className="min-w-0 lg:col-span-8" aria-live="polite">
        {result.blocker ? (
          <div className="rounded-[20px] border border-[#e0524a]/40 bg-[#e0524a]/10 p-5 text-sm text-[#f6c3bf]">{result.blocker}</div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {result.options.map((o) => (
              <OptionCard key={o.id} o={o} active={sameProject(o.config, config)} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

const sameProject = (a: ConfigState, b: ConfigState) =>
  (Object.keys(a.counts) as ModuleKind[]).every((k) => a.counts[k] === b.counts[k]) &&
  a.floors === b.floors && a.garage === b.garage && a.pool === b.pool && a.solar === b.solar

function OptionCard({ o, active }: { o: StudyOption; active: boolean }) {
  const { est, massing, config } = o
  const recommended = o.id === 'equilibrado'
  const land = est.land
  const apply = () => {
    configStore.set({ ...o.config, lot: configStore.get().lot })
    scrollToStage()
  }
  return (
    <li className={`flex min-w-0 flex-col rounded-[20px] border p-4 ${recommended ? 'border-accent-light/60 bg-white/[0.05]' : 'border-white/10 bg-white/[0.02]'}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold tracking-tight">{o.title}</h3>
        {recommended && (
          <span className="eyebrow flex items-center gap-1 rounded-full bg-accent-light/15 px-2 py-1 !text-xs text-accent-light">
            <Sparkles size={10} aria-hidden /> Recomendado
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs text-white/55">{o.tagline}</p>

      <PlanDiagram massing={massing} title={`Implantação do projeto ${o.title}`} />

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
        <Fact label="Investimento" value={`${compactBrl(est.low)} – ${compactBrl(est.high)}`} wide />
        {land ? <Fact label="+ Terreno (tabela)" value={brl(land)} wide /> : null}
        <Fact label="Construída" value={`${est.built} m²${est.deck ? ` + ${est.deck} deck` : ''}`} />
        <Fact label="Prazo" value={`${est.weeks} semanas`} />
        <Fact label="Programa" value={program(config)} wide />
      </dl>
      <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-[11px] leading-snug text-white/60">
        {o.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={apply}
        aria-pressed={active}
        className={`mt-4 flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors ${active ? 'bg-accent-light/20 text-accent-light' : recommended ? 'bg-paper text-ink hover:bg-white' : 'border border-white/20 text-white/85 hover:border-white/50'}`}
      >
        {active ? <><Check size={15} aria-hidden /> No 3D</> : `Ver ${o.title} no 3D`}
      </button>
    </li>
  )
}

function program(c: ConfigState) {
  const plural: Record<ModuleKind, string> = { core: 'cores', living: 'livings', suite: 'suítes', studio: 'studios', deck: 'decks' }
  const parts = MODULE_TYPES.filter((t) => c.counts[t.kind] > 0 && t.kind !== 'core').map((t) => `${c.counts[t.kind]} ${c.counts[t.kind] > 1 ? plural[t.kind] : t.name.toLowerCase()}`)
  const vagas = c.garage ? `${c.garage} ${c.garage > 1 ? 'vagas' : 'vaga'}` : 'sem garagem'
  return [...parts, c.floors === 2 ? 'sobrado' : 'térreo', vagas, c.pool ? 'piscina' : ''].filter(Boolean).join(' · ')
}

const KIND_FILL: Record<ModuleKind, string> = { core: '#c9c3b6', living: '#e9e4d8', suite: '#a9c7b6', studio: '#b9b2cf', deck: '#8e5f3a' }

/** Planta de implantação (vista de cima) gerada do mesmo `Massing` que alimenta o 3D. Rua embaixo. */
function PlanDiagram({ massing, title }: { massing: Massing; title: string }) {
  const { lot, envelope, carport, pool, modules } = massing
  const pad = 1.2
  const x0 = -lot.w / 2 - pad
  const y0 = -lot.d / 2 - pad
  const w = lot.w + 2 * pad
  const h = lot.d + 2 * pad + 3
  const front = lot.d / 2
  const ground = modules.filter((m) => m.level === 0)
  const upper = modules.filter((m) => m.level === 1)
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} className="my-3 h-40 w-full" role="img" aria-label={`${title}: lote de ${m1(lot.w)} × ${m1(lot.d)} m, rua na parte de baixo`}>
      <rect x={x0} y={front + 0.6} width={w} height={h} fill="#2b2d30" />
      <rect x={-lot.w / 2} y={-lot.d / 2} width={lot.w} height={lot.d} fill="#33443a" stroke="#ffffff40" strokeWidth={0.12} />
      {envelope && (
        <rect x={envelope.x - envelope.w / 2} y={envelope.z - envelope.d / 2} width={envelope.w} height={envelope.d} fill="none" stroke="#ffffff55" strokeWidth={0.1} strokeDasharray="0.5 0.4" />
      )}
      {pool && <rect x={pool.x - pool.w / 2} y={pool.z - pool.d / 2} width={pool.w} height={pool.d} rx={0.3} fill="#5fb3d0" />}
      {carport && (
        <rect x={carport.x - carport.w / 2} y={carport.z - carport.d / 2} width={carport.w} height={carport.d} fill="#55595d" stroke="#9aa0a5" strokeWidth={0.1} strokeDasharray="0.4 0.3" />
      )}
      {ground.map((m) => (
        <rect key={m.key} x={m.x - halfX(m)} y={m.z - halfZ(m)} width={2 * halfX(m)} height={2 * halfZ(m)} fill={KIND_FILL[m.kind]} stroke="#1a1d1f" strokeWidth={0.12} />
      ))}
      {upper.map((m) => (
        <rect key={m.key} x={m.x - halfX(m)} y={m.z - halfZ(m)} width={2 * halfX(m)} height={2 * halfZ(m)} fill="#a9c7b6" fillOpacity={0.35} stroke="#d9efe2" strokeWidth={0.16} strokeDasharray="0.6 0.3" />
      ))}
      <text x={0} y={front + 2.2} fontSize={1} fill="#ffffff90" textAnchor="middle" letterSpacing={0.2}>RUA · {m1(lot.w)} m</text>
    </svg>
  )
}

/** legenda compartilhada pelas plantas do estudo */
export function PlanLegend() {
  const items: [string, string][] = [['Core', KIND_FILL.core], ['Living', KIND_FILL.living], ['Suíte', KIND_FILL.suite], ['Studio', KIND_FILL.studio], ['Deck', KIND_FILL.deck], ['Piscina', '#5fb3d0'], ['Garagem', '#55595d']]
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/60">
      {items.map(([k, c]) => (
        <span key={k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} />{k}</span>
      ))}
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-dashed border-[#d9efe2]" />Pavimento superior</span>
      <span>Tracejado: faixa edificável</span>
    </div>
  )
}

function Fact({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? 'col-span-2' : ''}`}>
      <dt className="eyebrow !text-xs text-white/55">{label}</dt>
      <dd className="mt-0.5 font-medium text-white/90 [overflow-wrap:anywhere]">{value}</dd>
    </div>
  )
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <div className="flex items-center rounded-full border border-white/15" role="group" aria-label={label}>
        <button type="button" aria-label={`Menos ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10 disabled:opacity-25">
          <Minus size={16} />
        </button>
        <span className="w-6 text-center font-mono text-sm tabular-nums" aria-live="polite">{value}</span>
        <button type="button" aria-label={`Mais ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10 disabled:opacity-25">
          <Plus size={16} />
        </button>
      </div>
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 min-w-0 truncate rounded-full border px-2 text-xs transition-colors ${on ? 'border-accent-light bg-white/5 text-white' : 'border-white/15 text-white/65 hover:border-white/35'}`}
    >
      {children}
    </button>
  )
}

/** leva ao palco 3D (o resultado da escolha fica visível logo em seguida) */
function scrollToStage() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById('palco-3d')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
