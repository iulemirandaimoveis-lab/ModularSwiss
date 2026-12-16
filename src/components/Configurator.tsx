import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Minus, Plus, RotateCcw, ArrowUpRight, Info, Move3d, ChevronLeft, ChevronRight, Sun, Sunset, Moon } from 'lucide-react'
import SceneSlot from './SceneSlot'
import { ViewerControls } from './ViewerControls'
import { useViewer } from '../lib/viewer'
import LotPicker from './LotPicker'
import ProjectAdvisor, { PlanLegend } from './ProjectAdvisor'
import { SectionLabel, SplitTitle } from './Primitives'
import { FINISHES, GARAGE_MAX, LOT_RULES, LOT_SETBACKS, MODULE_DEPTH, MODULE_TYPES } from '../data/content'
import { PLANNED_DEVELOPMENTS } from '../data/developments'
import { ESTIMATE, PRESETS, budget, configStore, estimate, layoutMassing, useConfig } from '../lib/configurator'
import { brl, compactBrl } from '../lib/site'
import { ATMOSPHERE_LIST, atmosphereStore, useAtmosphere, type AtmosphereId } from '../three/atmosphere'

/*
 * Leis de UX aplicadas neste componente:
 * - Fitts: todo alvo de toque ≥ 44 px (steppers, toggle, redefinir).
 * - Hick / Miller: decisão dividida em etapas numeradas (terreno → projeto), com no máximo 5 opções cada.
 * - Goal-gradient: etapas 01→06 e CTA final com o resumo do projeto.
 * - Doherty: métricas atualizam em < 400 ms e são anunciadas (aria-live).
 * - Von Restorff / posição serial: investimento destacado e lido primeiro.
 * - Região comum / proximidade: palco 3D e investimento fixos no topo (mobile e desktop)
 *   enquanto o usuário ajusta — padrão dos configuradores automotivos.
 * - Divulgação progressiva: uma etapa por vez (abas + Anterior/Próximo + barra de progresso),
 *   com Resumo editável antes do CTA.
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
  const studioRef = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  const ctaRef = useRef<HTMLAnchorElement>(null)
  const tabEls = useRef<(HTMLButtonElement | null)[]>([])
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const showBar = useInView(studioRef)
  const { expanded } = useViewer()

  const go = (i: number, focus = false) => {
    if (i < 0 || i >= STEPS.length || i === step) return
    setDir(i > step ? 1 : -1)
    setStep(i)
    tabEls.current[i]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
    if (focus) tabEls.current[i]?.focus()
    // se o usuário rolou para dentro de um painel longo, volta ao início da etapa (logo abaixo do palco)
    const t = tabsRef.current
    if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const summary: { label: string; value: string; step?: number }[] = [
    ...(config.lot ? [{ label: 'Terreno', value: `Quadra ${config.lot.q} · lote ${[...config.lot.ns].sort((a, b) => a - b).join(', ')}` }] : []),
    { label: 'Módulos', value: `${e.modules} módulos · ${e.built} m²`, step: 1 },
    { label: 'Fachada', value: `${e.finish.name} · ${e.finish.tier}`, step: 2 },
    { label: 'Pavimentos', value: config.floors === 1 ? 'Térreo' : 'Sobrado com balanço', step: 3 },
    {
      label: 'Implantação',
      value: [`${config.garage} ${config.garage === 1 ? 'vaga' : 'vagas'}`, config.pool && 'piscina', config.solar && 'energia solar'].filter(Boolean).join(' · '),
      step: 4,
    },
    { label: 'Prazo estimado', value: `${e.weeks} semanas` },
  ]

  return (
    <section id="configurador" data-nav-tone="dark" ref={sectionRef} className="relative bg-ink text-paper swiss-grid-dark">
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

      <div ref={studioRef} className="container-x grid grid-cols-1 gap-4 pb-28 pt-6 md:gap-6 md:pb-28 lg:grid-cols-12 lg:items-start">
        {/* palco 3D + resultado — fixo no topo durante toda a configuração (mobile e desktop) */}
        <div
          id="palco-3d"
          {...(expanded ? { role: 'dialog', 'aria-modal': true, 'aria-label': 'Visualização 3D em tela cheia' } : {})}
          className={`flex min-w-0 flex-col overflow-hidden bg-gradient-to-b from-ink-3 to-ink ${
            expanded
              ? 'fixed inset-0 z-[80] h-[100dvh]'
              : 'sticky top-2 z-30 scroll-mt-4 rounded-[24px] border border-white/10 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] md:rounded-[28px] lg:top-24 lg:col-span-8 lg:scroll-mt-24'
          }`}
        >
          <div
            className={`relative ${
              expanded ? 'min-h-0 flex-1' : 'h-[clamp(230px,38svh,340px)] md:h-[clamp(320px,50svh,480px)] lg:h-[clamp(460px,calc(100svh-15rem),640px)]'
            }`}
          >
            <SceneSlot scene="configurator" className="absolute inset-0" />
            <div className="pointer-events-none absolute left-3 right-[150px] top-3 flex flex-wrap gap-1.5 md:left-6 md:right-[220px] md:top-6 md:gap-2">
              <Tag>{e.modules} módulos</Tag>
              <Tag>{config.floors === 1 ? 'Térreo' : 'Sobrado'}</Tag>
              <Tag>{e.finish.name}</Tag>
              {config.lot && <Tag>Q{config.lot.q} · L{[...config.lot.ns].sort((a, b) => a - b).map((n) => String(n).padStart(2, '0')).join('–')}</Tag>}
              {fit.real && massing.mode === 'linear' && <Tag>Implantação linear</Tag>}
              {fit.real && !fit.fits && <span className="eyebrow rounded-full border border-[#e0524a]/60 bg-[#e0524a]/15 px-3 py-1.5 !text-[10px] text-[#f0a49e] backdrop-blur">Excede o lote</span>}
            </div>
            <AtmosphereSwitch shifted={expanded} />
            <span
              className={`eyebrow pointer-events-none absolute items-center gap-1.5 !text-[9px] text-white/55 ${
                expanded ? 'left-1/2 top-[calc(env(safe-area-inset-top)+1.4rem)] hidden -translate-x-1/2 md:flex' : 'bottom-8 right-24 hidden lg:flex'
              }`}
            >
              <Move3d size={12} aria-hidden /> {expanded ? 'Arraste para girar · role ou pince para zoom · botão direito move' : 'Arraste para girar'}
            </span>
            <ViewerControls />
          </div>

          <dl
            aria-live="polite"
            className="relative z-10 m-2 -mt-[62px] grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-x-4 rounded-2xl border border-white/10 bg-ink/75 px-3 py-2 backdrop-blur-md md:m-6 md:mt-0 md:grid-cols-[1.6fr_1fr_1fr] md:gap-y-4 md:p-5"
          >
            <Metric label="Investimento estimado" value={range} highlight note={e.land ? `+ terreno ${compactBrl(e.land)} (tabela)` : undefined} />
            <Metric label="Área" value={`${e.built} m²`} />
            <Metric label="Prazo" value={`${e.weeks} sem.`} />
          </dl>
        </div>

        {/* estúdio: uma decisão por vez, com abas, progresso e navegação Anterior/Próximo */}
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-4">
          <div ref={tabsRef} className="scroll-mt-[calc(38svh+1.5rem)] md:scroll-mt-[calc(50svh+7rem)] lg:scroll-mt-24">
            <div className="mb-2 flex items-center gap-3">
              <span className="eyebrow hidden shrink-0 text-white/65 md:inline">
                <span className="text-accent-light">{String(step + 1).padStart(2, '0')}</span> / {String(STEPS.length).padStart(2, '0')}
              </span>
              <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
                <motion.div className="h-full bg-accent-light" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} />
              </div>
              <button
                type="button"
                onClick={() => configStore.reset()}
                className="eyebrow -my-2 -mr-2 flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-white/55 transition-colors hover:bg-white/5 hover:text-white"
              >
                <RotateCcw size={12} aria-hidden /> Redefinir
              </button>
            </div>
            <div role="tablist" aria-label="Etapas do projeto" className="-mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0 lg:flex-wrap">
              {STEPS.map((st, i) => (
                <button
                  key={st.id}
                  id={`tab-${st.id}`}
                  ref={(el) => {
                    tabEls.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  aria-selected={step === i}
                  aria-controls={`painel-${st.id}`}
                  tabIndex={step === i ? 0 : -1}
                  onClick={() => go(i)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'ArrowRight') go(Math.min(STEPS.length - 1, i + 1), true)
                    if (ev.key === 'ArrowLeft') go(Math.max(0, i - 1), true)
                  }}
                  className={`relative min-h-11 shrink-0 snap-start rounded-full border px-4 text-sm transition-colors ${
                    step === i ? 'border-paper bg-paper text-ink' : i < step ? 'border-white/25 text-white/85' : 'border-white/10 text-white/60 hover:border-white/30'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={STEPS[step].id}
              id={`painel-${STEPS[step].id}`}
              role="tabpanel"
              aria-labelledby={`tab-${STEPS[step].id}`}
              initial={{ opacity: 0, x: dir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -24 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-w-0 flex-col gap-4"
            >
              {STEPS[step].id === 'tipologia' && (
                <Panel compact step="03" title="Ponto de partida · tipologias Modular Swiss">
                  <div className="grid grid-cols-1 gap-2">
                    {PRESETS.map((p) => {
                      const pe = estimate({ ...p.config, finish: config.finish, lot: config.lot })
                      return (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => configStore.set({ ...p.config, finish: config.finish, lot: config.lot })}
                          className="flex min-h-14 min-w-0 items-center justify-between gap-3 rounded-2xl border border-white/15 px-4 text-left transition-colors hover:border-white/40"
                        >
                          <span className="min-w-0">
                            <span className="block font-medium">{p.name}</span>
                            <span className="block truncate font-mono text-[11px] text-white/55">{pe.modules} módulos · {pe.built} m²</span>
                          </span>
                          <span className="shrink-0 font-mono text-xs text-white/70">a partir de {compactBrl(pe.low)}</span>
                        </button>
                      )
                    })}
                  </div>
                  <p className="mt-3 text-xs text-white/55">Escolha uma base e personalize nas próximas etapas — o 3D e o orçamento acompanham cada ajuste.</p>
                </Panel>
              )}

              {STEPS[step].id === 'modulos' && (
                <Panel compact step="04" title="Módulos">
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
              )}

              {STEPS[step].id === 'fachada' && (
                <Panel compact step="05" title="Fachada">
                  <div className="grid grid-cols-1 gap-2">
                    {FINISHES.map((f) => {
                      const active = config.finish === f.id
                      return (
                        <button
                          type="button"
                          key={f.id}
                          aria-pressed={active}
                          onClick={() => configStore.set({ finish: f.id })}
                          className={`flex min-w-0 items-center gap-3 rounded-2xl border p-2.5 text-left transition-colors duration-300 ${active ? 'border-accent-light bg-white/[0.06]' : 'border-white/10 hover:border-white/30'}`}
                        >
                          <span className="flex h-12 w-16 shrink-0 overflow-hidden rounded-xl">
                            <span className="flex-[2]" style={{ background: f.swatch[0] }} />
                            <span className="flex-1" style={{ background: f.swatch[1] }} />
                            <span className="flex-1" style={{ background: f.swatch[2] }} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="truncate font-medium">{f.name}</span>
                              <span className="shrink-0 font-mono text-[11px] text-white/55">{brl(f.pricePerM2)}/m²</span>
                            </span>
                            <span className="eyebrow block truncate !text-[9px] !tracking-[0.12em] text-white/50">{f.tier}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <p className="mt-3 text-xs text-white/55">{e.finish.description}</p>
                </Panel>
              )}

              {STEPS[step].id === 'pavimentos' && (
                <Panel compact step="06" title="Pavimentos">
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
              )}

              {STEPS[step].id === 'implantacao' && (
                <Panel compact step="07" title="Implantação">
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
              )}

              {STEPS[step].id === 'resumo' && (
                <>
                  <Panel compact step="08" title="Seu projeto">
                    <ul className="divide-y divide-white/10 text-sm">
                      {summary.map((row) => (
                        <li key={row.label} className="flex items-center justify-between gap-3 py-2.5">
                          <span className="min-w-0">
                            <span className="eyebrow block !text-[9px] text-white/50">{row.label}</span>
                            <span className="block truncate">{row.value}</span>
                          </span>
                          {row.step !== undefined && (
                            <button
                              type="button"
                              onClick={() => go(row.step!)}
                              className="eyebrow -mr-2 min-h-11 shrink-0 rounded-full px-3 !text-[10px] text-white/60 transition-colors hover:bg-white/5 hover:text-white"
                              aria-label={`Alterar ${row.label.toLowerCase()}`}
                            >
                              Alterar
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </Panel>
                  <a ref={ctaRef} href="#contato" className="btn-primary min-h-14 justify-between">
                    <span className="min-w-0">
                      Receber estudo técnico deste projeto
                      <span className="block text-xs font-normal text-white/70">{e.built} m² · {range}</span>
                    </span>
                    <ArrowUpRight size={18} className="shrink-0" aria-hidden />
                  </a>
                  <BudgetDetails lines={lines} total={e.total} range={range} land={e.land} floors={config.floors} pool={config.pool} weeks={e.weeks} />
                </>
              )}
            </motion.div>
          </AnimatePresence>

          {/* navegação inline (tablet/desktop); no mobile ela vive na barra inferior */}
          <div className="hidden items-center justify-between gap-3 md:flex">
            <button
              type="button"
              onClick={() => go(step - 1)}
              disabled={step === 0}
              className="flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm text-white/75 transition-colors hover:border-white/40 hover:text-white disabled:opacity-0"
            >
              <ChevronLeft size={16} aria-hidden /> Anterior
            </button>
            {step < STEPS.length - 1 && (
              <button type="button" onClick={() => go(step + 1)} className="btn-primary min-h-11 !px-5 !py-2.5">
                Próximo: {STEPS[step + 1].label} <ChevronRight size={16} aria-hidden />
              </button>
            )}
          </div>

          <p className="flex gap-2 text-[11px] leading-relaxed text-white/55">
            <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
            Valores ilustrativos para orientar a conversa inicial. O terreno não entra na faixa: aparece à parte quando a tabela comercial informa o preço. Incluem estimativa de fundação,
            transporte, içamento e dos itens de implantação escolhidos; não constituem proposta comercial.
            Visualização volumétrica, não substitui o projeto executivo.
          </p>
        </div>
      </div>

      {/* barra de etapas mobile (padrão configurador automotivo): preço ao vivo + Anterior/Próximo */}
      <AnimatePresence>
        {showBar && !expanded && (
          <motion.div
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            exit={{ y: '110%' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/90 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-xl md:hidden"
          >
            <div className="mx-auto flex max-w-xl items-center gap-2">
              <button
                type="button"
                onClick={() => go(step - 1)}
                disabled={step === 0}
                aria-label="Etapa anterior"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 text-white/80 disabled:opacity-30"
              >
                <ChevronLeft size={18} aria-hidden />
              </button>
              <div className="min-w-0 flex-1">
                <span className="eyebrow block truncate !text-[9px] text-white/50">Etapa {step + 1} de {STEPS.length}</span>
                <span className="block truncate text-base font-semibold tracking-tight">{STEPS[step].label}</span>
              </div>
              {step < STEPS.length - 1 ? (
                <button type="button" onClick={() => go(step + 1)} className="btn-primary min-h-11 shrink-0 !px-4 !py-2.5">
                  Próximo <ChevronRight size={16} aria-hidden />
                </button>
              ) : (
                <a href="#contato" className="btn-primary min-h-11 shrink-0 !px-4 !py-2.5">
                  Estudo técnico <ArrowUpRight size={16} aria-hidden />
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

const STEPS = [
  { id: 'tipologia', label: 'Tipologia' },
  { id: 'modulos', label: 'Módulos' },
  { id: 'fachada', label: 'Fachada' },
  { id: 'pavimentos', label: 'Pavimentos' },
  { id: 'implantacao', label: 'Implantação' },
  { id: 'resumo', label: 'Resumo' },
] as const

/** Barra de etapas visível enquanto o estúdio (palco + controles) está na tela. */
function useInView(ref: React.RefObject<HTMLElement | null>) {
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([en]) => setVis(en.isIntersecting), { threshold: 0, rootMargin: '0px 0px -30% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return vis
}

function BudgetDetails({ lines, total, range, land, floors, pool, weeks }: {
  lines: { id: string; label: string; detail: string; value: number }[]
  total: number
  range: string
  land?: number | null
  floors: number
  pool: boolean
  weeks: number
}) {
  return (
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
            <td className="py-2 text-right font-mono font-medium tabular-nums">{brl(total)}</td>
          </tr>
          <tr className="border-t border-white/10">
            <th scope="row" className="py-2 pr-3 font-normal text-white/80">
              Faixa de investimento
              <span className="block text-[11px] text-white/55">−{pct(1 - ESTIMATE.rangeLow)} a +{pct(ESTIMATE.rangeHigh - 1)} sobre o total</span>
            </th>
            <td className="py-2 text-right font-mono tabular-nums">{range}</td>
          </tr>
          {land ? (
            <tr className="border-t border-white/10">
              <th scope="row" className="py-2 pr-3 font-normal text-white/80">
                Terreno (tabela comercial)
                <span className="block text-[11px] text-white/55">fora da faixa da casa; confirmar com vendas</span>
              </th>
              <td className="py-2 text-right font-mono tabular-nums">{brl(land)}</td>
            </tr>
          ) : null}
          <tr className="border-t border-white/10">
            <th scope="row" className="py-2 pr-3 font-normal text-white/80">
              Prazo
              <span className="block text-[11px] text-white/55">{ESTIMATE.baseWeeks} semanas-base + montagem por módulo{floors === 2 ? ` + ${ESTIMATE.twoFloorWeeks} (sobrado)` : ''}{pool ? ` + ${ESTIMATE.poolWeeks} (piscina)` : ''}</span>
            </th>
            <td className="py-2 text-right font-mono tabular-nums">{weeks} sem.</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-3 border-t border-white/10 pt-3 text-white/65">
        A confirmar no estudo técnico: terreno, sondagem e condições do solo, projetos legais e licenças,
        ligações às concessionárias.
      </p>
    </details>
  )
}

const ATM_ICON: Record<AtmosphereId, typeof Sun> = { dia: Sun, entardecer: Sunset, noite: Moon }

/** Ambiência do palco: controle de visualização (não é etapa do projeto, não altera orçamento). */
function AtmosphereSwitch({ shifted = false }: { shifted?: boolean }) {
  const current = useAtmosphere()
  return (
    <div
      role="radiogroup"
      aria-label="Ambiência da visualização 3D"
      className={`absolute top-3 z-10 flex rounded-full border border-white/15 bg-ink/60 p-0.5 backdrop-blur md:top-6 ${
        // em tela cheia, abre espaço para o botão Fechar no canto
        shifted ? 'right-16 top-[calc(env(safe-area-inset-top)+0.75rem)] md:right-20' : 'right-3 md:right-6'
      }`}
    >
      {ATMOSPHERE_LIST.map((a) => {
        const Icon = ATM_ICON[a.id]
        const active = current === a.id
        return (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={a.label}
            title={a.label}
            onClick={() => atmosphereStore.set(a.id)}
            className={`relative z-10 flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 transition-colors ${active ? 'text-ink' : 'text-white/75 hover:text-white'}`}
          >
            {active && <motion.span layoutId="atm-pill" className="absolute inset-0 -z-10 rounded-full bg-paper" transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }} />}
            <Icon size={15} aria-hidden />
            <span className="eyebrow hidden !text-[9px] md:inline">{a.label}</span>
          </button>
        )
      })}
    </div>
  )
}

function Panel({ step, title, action, compact = false, children }: { step: string; title: string; action?: React.ReactNode; compact?: boolean; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title} className="min-w-0 rounded-[20px] border border-white/10 bg-white/[0.03] p-4 md:rounded-[24px] md:p-5">
      {/* no estúdio a aba ativa já nomeia a etapa: no mobile o cabeçalho sai para dar espaço às opções */}
      <div className={`mb-3 items-center justify-between gap-3 ${compact ? 'hidden md:flex' : 'flex'}`}>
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
