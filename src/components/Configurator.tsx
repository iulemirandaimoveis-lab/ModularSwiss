import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Minus, Plus, RotateCcw, ArrowUpRight, Info, Move3d } from 'lucide-react'
import SceneSlot from './SceneSlot'
import LotPicker from './LotPicker'
import ProjectAdvisor, { PlanLegend } from './ProjectAdvisor'
import { SectionLabel, SplitTitle } from './Primitives'
import { FINISHES, GARAGE_MAX, LOT_RULES, LOT_SETBACKS, MODULE_DEPTH, MODULE_TYPES } from '../data/content'
import { PLANNED_DEVELOPMENTS } from '../data/developments'
import { ESTIMATE, PRESETS, budget, configStore, estimate, layoutMassing, useConfig } from '../lib/configurator'
import { brl, compactBrl } from '../lib/site'

/*
 * Leis de UX aplicadas neste componente:
 * - Fitts: todo alvo de toque ≥ 44 px (steppers, toggle, redefinir).
 * - Hick / Miller: decisão dividida em etapas numeradas (terreno → projeto), com no máximo 5 opções cada.
 * - Goal-gradient: etapas 01→06 e CTA final com o resumo do projeto.
 * - Doherty: métricas atualizam em < 400 ms e são anunciadas (aria-live).
 * - Von Restorff / posição serial: investimento destacado e lido primeiro.
 * - Região comum / proximidade: resultado fica sempre visível (palco fixo no desktop,
 *   barra-resumo no mobile) enquanto o usuário ajusta os controles.
 * - Tesler / prevenção de erro: opção indisponível explica por quê; estado inválido é corrigido.
 */
export default function Configurator() {
  const config = useConfig()
  const e = estimate(config)
  const massing = useMemo(() => layoutMassing(config), [config])
  const fit = massing.fit
  const lines = budget(config).lines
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
            <SplitTitle lines={['Componha.', <span key="b" className="text-white/55">Veja em tempo real.</span>]} />
          </h2>
          <p className="max-w-sm text-white/60 lg:col-span-4">
            Escolha o lote real na planta do loteamento ({PLANNED_DEVELOPMENTS.map((d) => d.name).join(', ')}), diga o que a família precisa e o motor recomenda o melhor
            projeto Modular Swiss para aquele terreno. Depois, ajuste módulo a módulo: volumetria, implantação e orçamento ao vivo.
          </p>
        </div>
      </div>

      <div className="container-x pt-10 md:pt-12">
        <Panel step="01" title="Terreno · planta real do loteamento">
          <LotPicker />
        </Panel>
        <div className="mt-6">
          <Panel step="02" title="Estudo de viabilidade · melhor projeto para o lote" action={<span className="hidden md:block"><PlanLegend /></span>}>
            <ProjectAdvisor />
          </Panel>
        </div>
      </div>

      <div className="container-x grid grid-cols-1 gap-6 pb-24 pt-6 md:pb-28 lg:grid-cols-12 lg:items-start">
        {/* palco 3D + resultado */}
        <div
          id="palco-3d"
          ref={stageRef}
          className="scroll-mt-24 flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-b from-ink-3 to-ink md:rounded-[28px] lg:sticky lg:top-24 lg:col-span-8"
        >
          <div className="relative h-[clamp(320px,78vw,480px)] lg:h-[clamp(460px,calc(100svh-15rem),640px)]">
            <SceneSlot scene="configurator" className="absolute inset-0" />
            <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap gap-2 md:inset-x-6 md:top-6">
              <Tag>{e.modules} módulos</Tag>
              <Tag>{config.floors === 1 ? 'Térreo' : 'Sobrado'}</Tag>
              <Tag>{e.finish.name}</Tag>
              {config.lot && <Tag>Q{config.lot.q} · L{[...config.lot.ns].sort((a, b) => a - b).map((n) => String(n).padStart(2, '0')).join('–')}</Tag>}
              {fit.real && massing.mode === 'linear' && <Tag>Implantação linear</Tag>}
              {fit.real && !fit.fits && <span className="eyebrow rounded-full border border-[#e0524a]/60 bg-[#e0524a]/15 px-3 py-1.5 !text-[10px] text-[#f0a49e] backdrop-blur">Excede o lote</span>}
            </div>
            <span className="eyebrow pointer-events-none absolute bottom-4 right-4 flex items-center gap-1.5 !text-[9px] text-white/55 md:bottom-6 md:right-6">
              <Move3d size={12} aria-hidden /> Arraste para girar
            </span>
          </div>

          <dl
            aria-live="polite"
            className="m-3 mt-0 grid grid-cols-2 gap-x-4 gap-y-4 rounded-2xl border border-white/10 bg-ink/70 p-4 backdrop-blur-md md:m-6 md:mt-0 md:grid-cols-[1.6fr_1fr_1fr] md:p-5"
          >
            <Metric label="Investimento estimado" value={range} highlight className="col-span-2 md:col-span-1" note={e.land ? `+ terreno ${compactBrl(e.land)} (tabela)` : undefined} />
            <Metric label="Área construída" value={`${e.built} m²`} />
            <Metric label="Prazo estimado" value={`${e.weeks} semanas`} />
          </dl>
        </div>

        {/* controles */}
        <div className="flex min-w-0 flex-col gap-4 md:gap-6 lg:col-span-4">
          <Panel step="03" title="Ponto de partida · tipologias Modular Swiss">
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => configStore.set({ ...p.config, finish: config.finish, lot: config.lot })}
                  className="min-h-11 min-w-0 truncate rounded-full border border-white/15 px-2 text-sm text-white/80 transition-colors hover:border-white/40 hover:text-white"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel step="04" title="Módulos" action={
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
                        <span className="font-mono text-[11px] text-white/55">{t.width * MODULE_DEPTH} m²</span>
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

          <Panel step="05" title="Fachada">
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
                      <span className="flex-1" style={{ background: f.swatch[2] }} />
                    </span>
                    <span className="block truncate text-sm font-medium">{f.name}</span>
                    <span className="eyebrow block truncate !text-[9px] !tracking-[0.12em] text-white/50">{f.tier}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-white/50">{e.finish.description}</p>
          </Panel>

          <Panel step="06" title="Pavimentos">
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

          <Panel step="07" title="Implantação">
            <div className="flex items-center justify-between gap-4 pb-3.5">
              <div>
                <span className="font-medium">Garagem coberta</span>
                <p className="text-xs text-white/55">{config.floors === 2 ? 'Sob o bloco íntimo em balanço' : 'Laje plana em balanço'}</p>
              </div>
              <div className="flex shrink-0 items-center rounded-full border border-white/15" role="group" aria-label="Vagas de garagem">
                <Step label="Remover vaga" disabled={config.garage <= 0} onClick={() => configStore.setGarage(-1)}><Minus size={16} /></Step>
                <span className="w-14 text-center font-mono text-xs tabular-nums" aria-live="polite">{config.garage} {config.garage === 1 ? 'vaga' : 'vagas'}</span>
                <Step label="Adicionar vaga" disabled={config.garage >= GARAGE_MAX} onClick={() => configStore.setGarage(1)}><Plus size={16} /></Step>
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
                  <FitInfo label="Coef. aproveitamento" value={(fit.far ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} />
                  <FitInfo label="Área permeável" value={`${Math.round((fit.permeable ?? 0) * 100)}%`} warn={(fit.permeable ?? 1) < LOT_RULES.minPermeable} />
                  <FitInfo label="Implantação" value={massing.mode === 'linear' ? 'Linear' : 'Frontal'} />
                </div>
                {!fit.fits && (
                  <p className="mt-3 text-[#f0a49e]">
                    O programa não cabe na faixa edificável deste terreno. Reduza módulos ou vagas, use o sobrado ou some um lote vizinho.
                  </p>
                )}
                {config.pool && !fit.poolFits && <p className="mt-2 text-[#f0a49e]">Sem espaço livre para a piscina neste terreno.</p>}
                <p className="mt-3 text-[11px] text-white/55">
                  Recuos de estudo: frontal {LOT_SETBACKS.front} m, laterais {LOT_SETBACKS.side} m, fundos {LOT_SETBACKS.back} m — validar com a legislação de Garanhuns e o regulamento do loteamento.
                </p>
              </div>
            ) : (
              <p className="mt-4 border-t border-white/10 pt-4 text-xs text-white/55">
                Terreno genérico. Escolha um lote na planta acima para verificar recuos e ocupação reais.
              </p>
            )}
          </Panel>

          <a ref={ctaRef} href="#contato" className="btn-primary min-h-14 justify-between">
            <span className="min-w-0">
              Receber estudo técnico deste projeto
              <span className="block text-xs font-normal text-white/70">{e.built} m² · {range}</span>
            </span>
            <ArrowUpRight size={18} className="shrink-0" aria-hidden />
          </a>
          <p className="flex gap-2 text-[11px] leading-relaxed text-white/55">
            <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
            Valores ilustrativos para orientar a conversa inicial. O terreno não entra na faixa: aparece à parte quando a tabela comercial informa o preço. Incluem estimativa de fundação,
            transporte, içamento e dos itens de implantação escolhidos; não constituem proposta comercial.
            Visualização volumétrica, não substitui o projeto executivo.
          </p>
          <details className="group rounded-[20px] border border-white/10 px-5 py-4 text-[12px] text-white/70 open:bg-white/[0.03]">
            <summary className="eyebrow flex min-h-6 cursor-pointer list-none items-center justify-between text-white/70">
              Orçamento detalhado
              <span className="text-base transition-transform group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <table className="mt-3 w-full text-left">
              <caption className="sr-only">Orçamento paramétrico item a item</caption>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.id} className="border-t border-white/10 align-top">
                    <th scope="row" className="py-2 pr-3 font-normal text-white/80">
                      {l.label}
                      <span className="block text-[11px] text-white/55">{l.detail}</span>
                    </th>
                    <td className="py-2 text-right font-mono tabular-nums">{brl(l.value)}</td>
                  </tr>
                ))}
                <tr className="border-t border-white/25">
                  <th scope="row" className="py-2 pr-3 font-medium">Total de referência</th>
                  <td className="py-2 text-right font-mono font-medium tabular-nums">{brl(e.total)}</td>
                </tr>
                <tr className="border-t border-white/10">
                  <th scope="row" className="py-2 pr-3 font-normal text-white/80">
                    Faixa de investimento
                    <span className="block text-[11px] text-white/55">−{pct(1 - ESTIMATE.rangeLow)} a +{pct(ESTIMATE.rangeHigh - 1)} sobre o total</span>
                  </th>
                  <td className="py-2 text-right font-mono tabular-nums">{range}</td>
                </tr>
                {e.land ? (
                  <tr className="border-t border-white/10">
                    <th scope="row" className="py-2 pr-3 font-normal text-white/80">
                      Terreno (tabela comercial)
                      <span className="block text-[11px] text-white/55">fora da faixa da casa; confirmar com vendas</span>
                    </th>
                    <td className="py-2 text-right font-mono tabular-nums">{brl(e.land)}</td>
                  </tr>
                ) : null}
                <tr className="border-t border-white/10">
                  <th scope="row" className="py-2 pr-3 font-normal text-white/80">
                    Prazo
                    <span className="block text-[11px] text-white/55">{ESTIMATE.baseWeeks} semanas-base + montagem por módulo{config.floors === 2 ? ` + ${ESTIMATE.twoFloorWeeks} (sobrado)` : ''}{config.pool ? ` + ${ESTIMATE.poolWeeks} (piscina)` : ''}</span>
                  </th>
                  <td className="py-2 text-right font-mono tabular-nums">{e.weeks} sem.</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-3 border-t border-white/10 pt-3 text-white/65">
              A confirmar no estudo técnico: terreno, sondagem e condições do solo, projetos legais e licenças,
              ligações às concessionárias.
            </p>
          </details>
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

function FitInfo({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <span className="eyebrow block !text-[9px] text-white/55">{label}</span>
      <span className={`mt-0.5 block font-mono text-sm ${warn ? 'text-[#f0a49e]' : 'text-white/85'}`}>{value}</span>
    </div>
  )
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`flex min-h-11 items-center justify-between rounded-full border px-4 text-sm transition-colors ${on ? 'border-accent-light bg-white/5 text-white' : 'border-white/15 text-white/60 hover:border-white/30'}`}
    >
      {children}
      <span className={`h-2 w-2 rounded-full transition-colors ${on ? 'bg-accent-light' : 'bg-white/20'}`} />
    </button>
  )
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="eyebrow rounded-full border border-white/15 bg-ink/60 px-3 py-1.5 !text-[10px] text-white/75 backdrop-blur">{children}</span>
}

function Metric({ label, value, highlight = false, className = '', note }: { label: string; value: string; highlight?: boolean; className?: string; note?: string }) {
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
        {note && <span className="mt-0.5 block text-[11px] text-white/60">{note}</span>}
      </dd>
    </div>
  )
}

const pct = (x: number) => `${Math.round(x * 100)}%`
