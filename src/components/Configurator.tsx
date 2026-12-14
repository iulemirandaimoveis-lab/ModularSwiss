import { AnimatePresence, motion } from 'motion/react'
import { Minus, Plus, RotateCcw, ArrowUpRight, Info, Move3d } from 'lucide-react'
import SceneSlot from './SceneSlot'
import LotPicker from './LotPicker'
import { SectionLabel, SplitTitle } from './Primitives'
import { FINISHES, GARAGE_MAX, LOT_SETBACKS, MODULE_DEPTH, MODULE_TYPES } from '../data/content'
import { useMemo } from 'react'
import { PRESETS, configStore, estimate, layoutMassing, useConfig } from '../lib/configurator'
import { compactBrl } from '../lib/site'

export default function Configurator() {
  const config = useConfig()
  const e = estimate(config)
  const fit = useMemo(() => layoutMassing(config).fit, [config])
  const upperDisabled = config.counts.suite + config.counts.studio === 0

  return (
    <section id="configurador" className="relative bg-ink text-paper swiss-grid-dark">
      <div className="container-x pt-28">
        <SectionLabel n="03" dark>Configurador</SectionLabel>
        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2 className="display text-[clamp(44px,6.5vw,104px)] lg:col-span-8">
            <SplitTitle lines={['Componha.', <span key="b" className="text-white/40">Veja em tempo real.</span>]} />
          </h2>
          <p className="max-w-sm text-white/60 lg:col-span-4">
            Escolha o lote real na planta do Bougainville, parta de uma tipologia e componha módulo a módulo.
            Volumetria, implantação, ocupação e faixa de investimento se atualizam instantaneamente.
          </p>
        </div>
      </div>

      <div className="container-x pt-12">
        <div className="mb-5 flex items-baseline gap-3">
          <span className="font-mono text-xs text-accent-light">01</span>
          <span className="eyebrow text-white/70">Terreno · planta real do loteamento</span>
        </div>
        <LotPicker />
        <div className="mb-0 mt-14 flex items-baseline gap-3">
          <span className="font-mono text-xs text-accent-light">02</span>
          <span className="eyebrow text-white/70">Projeto · motor de configuração</span>
        </div>
      </div>

      <div className="container-x grid gap-6 pb-28 pt-5 lg:grid-cols-12">
        {/* palco 3D */}
        <div className="relative min-h-[520px] overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-ink-3 to-ink lg:col-span-8 lg:min-h-[640px]">
          <SceneSlot scene="configurator" className="absolute inset-0" />
          <div className="pointer-events-none absolute left-6 top-6 flex flex-wrap gap-2">
            <Tag>{e.modules} módulos</Tag>
            <Tag>{config.floors === 2 ? 'Sobrado' : 'Térreo'}</Tag>
            <Tag>{e.finish.name}</Tag>
            {config.lot && <Tag>Q{config.lot.q} · L{[...config.lot.ns].sort((a, b) => a - b).map((n) => String(n).padStart(2, '0')).join('–')}</Tag>}
            {fit.real && !fit.fits && <span className="eyebrow rounded-full border border-[#e0524a]/60 bg-[#e0524a]/15 px-3 py-1.5 text-[#f0a49e] backdrop-blur">Excede o lote</span>}
          </div>
          <span className="eyebrow pointer-events-none absolute right-6 top-7 hidden items-center gap-1.5 !text-[9px] text-white/40 sm:flex">
            <Move3d size={12} /> Arraste para girar
          </span>
          <div className="pointer-events-none absolute bottom-6 left-6 right-6 grid grid-cols-3 gap-4 rounded-2xl border border-white/10 bg-ink/70 p-5 backdrop-blur-md">
            <Metric label="Área construída" value={`${e.built} m²`} />
            <Metric label="Investimento estimado" value={`${compactBrl(e.low)} – ${compactBrl(e.high)}`} />
            <Metric label="Prazo estimado" value={`${e.weeks} semanas`} />
          </div>
        </div>

        {/* controles */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <Panel title="Ponto de partida · Bougainville">
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => configStore.set({ ...p.config, finish: config.finish, lot: config.lot })}
                  className="rounded-full border border-white/15 py-2.5 text-sm text-white/80 transition-colors hover:border-white/40 hover:text-white"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Módulos" action={
            <button onClick={() => configStore.reset()} className="eyebrow flex items-center gap-1.5 text-white/50 hover:text-white">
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
                        <span className="font-mono text-[11px] text-white/40">{t.width * MODULE_DEPTH} m²</span>
                      </div>
                      <p className="truncate text-xs text-white/45" title={t.description}>{t.description}</p>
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
                      <span className="flex-1" style={{ background: f.swatch[2] }} />
                    </span>
                    <span className="block text-sm font-medium">{f.name}</span>
                    <span className="eyebrow block !text-[9px] text-white/45">{f.tier}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-white/45">{e.finish.description}</p>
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

          <Panel title="Implantação">
            <div className="flex items-center justify-between gap-4 pb-3.5">
              <div>
                <span className="font-medium">Garagem coberta</span>
                <p className="text-xs text-white/45">{config.floors === 2 ? 'Sob o bloco íntimo em balanço' : 'Laje plana em balanço'}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1 rounded-full border border-white/15 p-1">
                <Step label="Remover vaga" disabled={config.garage <= 0} onClick={() => configStore.setGarage(-1)}><Minus size={14} /></Step>
                <span className="w-14 text-center font-mono text-xs tabular-nums">{config.garage} {config.garage === 1 ? 'vaga' : 'vagas'}</span>
                <Step label="Adicionar vaga" disabled={config.garage >= GARAGE_MAX} onClick={() => configStore.setGarage(1)}><Plus size={14} /></Step>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3.5">
              <Toggle on={config.pool} onClick={() => configStore.set({ pool: !config.pool })}>Piscina</Toggle>
              <Toggle on={config.solar} onClick={() => configStore.set({ solar: !config.solar })}>Energia solar</Toggle>
            </div>
            {fit.real ? (
              <div className="mt-4 border-t border-white/10 pt-4 text-xs text-white/60">
                <div className="grid grid-cols-2 gap-3">
                  <FitInfo label="Faixa edificável" value={`${fit.buildW.toFixed(1)} × ${fit.buildD.toFixed(1)} m`} />
                  <FitInfo label="Ocupada" value={`${fit.usedW.toFixed(1)} × ${fit.usedD.toFixed(1)} m`} warn={!fit.fits} />
                  <FitInfo label="Taxa de ocupação" value={`${Math.round((fit.occupancy ?? 0) * 100)}%`} />
                  <FitInfo label="Coef. aproveitamento" value={(fit.far ?? 0).toFixed(2)} />
                </div>
                {!fit.fits && (
                  <p className="mt-3 text-[#f0a49e]">
                    O programa não cabe na faixa edificável deste terreno. Reduza módulos ou vagas, use o sobrado ou some um lote vizinho.
                  </p>
                )}
                {config.pool && !fit.poolFits && <p className="mt-2 text-[#f0a49e]">Sem espaço livre para a piscina neste terreno.</p>}
                <p className="mt-3 text-[11px] text-white/35">
                  Recuos de estudo: frontal {LOT_SETBACKS.front} m, laterais {LOT_SETBACKS.side} m, fundos {LOT_SETBACKS.back} m — validar com a legislação de Garanhuns e o regulamento do loteamento.
                </p>
              </div>
            ) : (
              <p className="mt-4 border-t border-white/10 pt-4 text-xs text-white/45">
                Terreno genérico. Escolha um lote na planta acima para verificar recuos e ocupação reais.
              </p>
            )}
          </Panel>

          <a href="#contato" className="btn-primary justify-between !py-4">
            Receber estudo técnico deste projeto <ArrowUpRight size={18} />
          </a>
          <p className="flex gap-2 text-[11px] leading-relaxed text-white/40">
            <Info size={14} className="mt-0.5 shrink-0" />
            Valores ilustrativos, sem terreno, para orientar a conversa inicial. Incluem estimativa de fundação,
            transporte, içamento e dos itens de implantação escolhidos; não constituem proposta comercial.
            Visualização volumétrica, não substitui o projeto executivo.
          </p>
        </div>
      </div>
    </section>
  )
}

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

function FitInfo({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <span className="eyebrow block !text-[9px] text-white/40">{label}</span>
      <span className={`mt-0.5 block font-mono text-sm ${warn ? 'text-[#f0a49e]' : 'text-white/85'}`}>{value}</span>
    </div>
  )
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`flex items-center justify-between rounded-full border px-4 py-2.5 text-sm transition-colors ${on ? 'border-accent-light bg-white/5 text-white' : 'border-white/15 text-white/60 hover:border-white/30'}`}
    >
      {children}
      <span className={`h-2 w-2 rounded-full transition-colors ${on ? 'bg-accent-light' : 'bg-white/20'}`} />
    </button>
  )
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="eyebrow rounded-full border border-white/15 bg-ink/60 px-3 py-1.5 text-white/70 backdrop-blur">{children}</span>
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <span className="eyebrow block !text-[9px] text-white/45">{label}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mt-1 block truncate text-base font-semibold tracking-tight md:text-xl">
          {value}
        </motion.span>
      </AnimatePresence>
    </div>
  )
}
