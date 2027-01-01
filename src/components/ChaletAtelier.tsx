import SendStudy from './SendStudy'
import { chaletDoc } from '../lib/studyShare'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import {
  AlertTriangle, Check, ChevronLeft, ChevronRight, Info, LandPlot, Layers, Link2, Maximize2, Minimize2, Moon, RotateCcw, Sun, SunDim, Sunset,
} from 'lucide-react'
import SceneSlot from './SceneSlot'
import { chaletLayout, clearances, type ChaletLayout } from '../lib/chaletLayout'
import type { ImplantLevel } from '../lib/siteGeo'
import { SwissCross } from './Primitives'
import {
  ALL_MODELS, BRAND_ACCENTS, CHALET_STEPS, LINES, CLADDINGS, FRAMES, GLASSES, LANDSCAPES, LEDS, MOODS, ROOFS, SILHOUETTES, STONES, TECH,
  type ChaletStepId, type MoodId, type Swatched,
  roomsText, modelNeed, type ChaletModel,
} from '../data/chalets'
import { activeTech, buildCode, chaletEstimate, chaletStore, techSpec, monogram, sanitizeBrand, shareUrl, useChalet, type ChaletState, type Fit, type LotInfo } from '../lib/chalet'
import { EASE } from '../lib/motion'
import { brl, compactBrl } from '../lib/site'

const MOOD_ICON: Record<MoodId, ReactNode> = { day: <Sun size={15} />, golden: <Sunset size={15} />, blue: <SunDim size={15} />, night: <Moon size={14} /> }

export default function ChaletAtelier() {
  const s = useChalet()
  const e = useMemo(() => chaletEstimate(s), [s])
  const code = buildCode(s)
  const stepIndex = CHALET_STEPS.findIndex((x) => x.id === s.step)
  const studio = useRef<HTMLDivElement>(null)
  const [full, setFull] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === studio.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  const rail = useRef<HTMLElement>(null)
  const go = (i: number) => {
    chaletStore.ui({ step: CHALET_STEPS[(i + CHALET_STEPS.length) % CHALET_STEPS.length].id, exploded: false, plan: false })
    // no celular o painel muda de altura: se o trilho ficou acima da tela, a pessoa volta ao início da nova etapa
    const el = rail.current
    if (el && window.innerWidth < 1024 && el.getBoundingClientRect().top < 0) {
      requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }))
    }
  }

  const onKey = (ev: KeyboardEvent<HTMLDivElement>) => {
    const tag = (ev.target as HTMLElement).tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA') return
    if (ev.key === 'ArrowRight') go(stepIndex + 1)
    if (ev.key === 'ArrowLeft') go(stepIndex - 1)
  }

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void studio.current?.requestFullscreen?.()
  }

  const share = async () => {
    const url = shareUrl(s)
    window.history.replaceState(null, '', url)
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      /* sem permissão de clipboard: a URL já está na barra de endereço */
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
  }

  return (
    <div className="relative" style={{ '--brand': s.brandColor } as CSSProperties}>
      <div className="container-x pb-20 pt-4">
        <div
          ref={studio}
          onKeyDown={onKey}
          className={`relative overflow-hidden border border-white/10 bg-ink-2 ${full ? 'h-screen rounded-none' : 'rounded-[28px] lg:h-[min(90vh,880px)] lg:min-h-[680px]'}`}
          aria-label="Atelier de configuração"
        >
          {/* palco 3D */}
          <div className="relative h-[56svh] min-h-[380px] max-h-[560px] lg:absolute lg:inset-0 lg:h-auto lg:max-h-none">
            <SceneSlot className="absolute inset-0" />
            <Sweep k={code} />

            {/* identificação da build */}
            <div className="pointer-events-none absolute left-5 top-[76px] z-10 max-w-[85%] md:left-7 md:top-7 md:max-w-[60%]">
              <div className="eyebrow hidden items-center gap-2 text-white/70 md:flex">
                <span className="h-2 w-2 rounded-full" style={{ background: s.brandColor }} />
                Linha {e.model.line === 'chale' ? 'Chalés' : 'Quadrados'}, {e.terrain.id === 'proprio' ? 'terreno próprio' : e.terrain.name}
              </div>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={`${e.model.id}-${e.terrain.id}`} initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }} transition={{ duration: 0.6, ease: EASE }}>
                  <div className="text-xl font-semibold tracking-[-0.045em] md:mt-2 md:text-4xl 2xl:text-6xl">{e.model.name}</div>
                  <div className="mt-1 hidden text-sm text-white/70 md:block">{e.model.tagline}, silhueta {e.silhouette.name}</div>
                </motion.div>
              </AnimatePresence>
              <div className="mt-3 hidden font-mono text-[11px] tracking-[0.2em] text-white/60 md:block">{code}</div>
            </div>

            {/* barra de ferramentas */}
            <div className="absolute left-5 right-5 top-4 z-10 flex flex-wrap items-center justify-start gap-2 md:left-auto md:right-7 md:top-7 md:justify-end lg:right-[436px]">
              {/* celular: um botão só alterna a luz (a barra cabe em uma linha, sem cobrir o título) */}
              <Tool
                label={`Luz da cena: ${MOODS.find((m) => m.id === s.mood)?.name}. Trocar`}
                onClick={() => chaletStore.ui({ mood: MOODS[(MOODS.findIndex((m) => m.id === s.mood) + 1) % MOODS.length].id })}
                className="sm:hidden"
              >
                {MOOD_ICON[s.mood]}
              </Tool>
              <MoodPicker mood={s.mood} className="hidden sm:flex" />
              <Tool label={s.exploded ? 'Fechar a casa' : 'Ver a casa por dentro'} active={s.exploded} onClick={() => chaletStore.ui({ exploded: !s.exploded, plan: false })}><Layers size={15} /></Tool>
              <Tool label={s.plan ? 'Voltar à vista da casa' : 'Ver a implantação no terreno'} active={s.plan} onClick={() => chaletStore.ui({ plan: !s.plan, exploded: false })}><LandPlot size={15} /></Tool>
              <Tool label="Remontar" onClick={() => chaletStore.rebuild()}><RotateCcw size={15} /></Tool>
              <Tool label={copied ? 'Link copiado' : 'Copiar link desta configuração'} active={copied} onClick={share}>{copied ? <Check size={15} /> : <Link2 size={15} />}</Tool>
              <Tool label={full ? 'Sair da tela cheia' : 'Tela cheia'} onClick={toggleFull} className="hidden md:grid">{full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</Tool>
            </div>

            {/* métricas ao vivo */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 md:bottom-5 md:left-7 md:right-5 lg:bottom-[104px] lg:right-auto">
              <div className="flex flex-wrap items-end gap-x-5 gap-y-2 rounded-2xl border border-white/10 bg-ink/55 px-4 py-3 backdrop-blur-md md:gap-x-8 md:px-5 md:py-4">
                <Metric label="Investimento estimado">
                  <AnimatedBrl value={e.low} /> – <AnimatedBrl value={e.high} />
                  <Delta value={e.total} />
                </Metric>
                <Metric label="Área construída">{e.model.built} m²</Metric>
                <span className="hidden sm:block"><Metric label="Prazo">{e.weeks} semanas</Metric></span>
              </div>
            </div>

            {!s.touched && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.6, duration: 1 }} className="pointer-events-none absolute inset-x-0 bottom-[200px] z-10 hidden text-center lg:block lg:pr-[420px]">
                <span className="eyebrow rounded-full border border-white/15 bg-ink/50 px-4 py-2 text-white/70 backdrop-blur">Arraste para girar a casa</span>
              </motion.p>
            )}
          </div>

          {/* trilho de etapas */}
          <nav ref={rail} aria-label="Etapas da configuração" className="relative z-10 scroll-mt-20 border-t border-white/10 bg-ink/80 backdrop-blur-xl lg:absolute lg:bottom-0 lg:left-0 lg:right-[420px] lg:border-t-0 lg:bg-transparent lg:backdrop-blur-0">
            <div className="flex items-center gap-2 px-3 py-3 lg:px-7 lg:py-6">
              <RailBtn label="Etapa anterior" onClick={() => go(stepIndex - 1)}><ChevronLeft size={16} /></RailBtn>
              <div className="min-w-0 flex-1 px-1 lg:hidden" aria-live="polite">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{CHALET_STEPS[stepIndex].label}</span>
                  <span className="shrink-0 text-xs text-white/60">Etapa {stepIndex + 1} de {CHALET_STEPS.length}</span>
                </div>
                <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: `repeat(${CHALET_STEPS.length}, 1fr)` }} aria-hidden>
                  {CHALET_STEPS.map((st, i) => (
                    <span key={st.id} className={`h-1 rounded-full transition-colors duration-500 ${i <= stepIndex ? '' : 'bg-white/15'}`} style={i <= stepIndex ? { background: 'var(--brand)' } : undefined} />
                  ))}
                </div>
              </div>
              <ol className="hidden flex-1 gap-1 overflow-x-auto rounded-full border border-white/10 bg-ink/60 p-1 backdrop-blur-md lg:flex" data-lenis-prevent>
                {CHALET_STEPS.map((st, i) => {
                  const on = st.id === s.step
                  const done = i < stepIndex
                  return (
                    <li key={st.id} className="flex-1">
                      <button onClick={() => go(i)} aria-current={on ? 'step' : undefined} className={`relative flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-xs transition-colors ${on ? 'text-ink' : done ? 'text-white/85' : 'text-white/60 hover:text-white'}`}>
                        {on && <motion.span layoutId="step-pill" className="absolute inset-0 rounded-full bg-paper" transition={{ type: 'spring', bounce: 0.18, duration: 0.55 }} />}
                        <span className="relative text-[11px] tabular-nums opacity-70">{i + 1}</span>
                        <span className="relative">{st.label}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
              <RailBtn label="Próxima etapa" onClick={() => go(stepIndex + 1)} primary><ChevronRight size={16} /></RailBtn>
            </div>
          </nav>

          {/* painel de opções */}
          <aside className="relative z-10 flex flex-col border-white/10 bg-ink lg:absolute lg:bottom-5 lg:right-5 lg:top-5 lg:w-[400px] lg:rounded-[22px] lg:border lg:bg-ink/75 lg:backdrop-blur-xl">
            <div className="flex items-baseline justify-between border-b border-white/10 px-6 py-5">
              <h3 className="text-2xl font-semibold tracking-tight">{STEP_TITLES[s.step]}</h3>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 lg:min-h-0" data-lenis-prevent>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={s.step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35, ease: EASE }}>
                  <StepBody step={s.step} s={s} e={e} code={code} />
                </motion.div>
              </AnimatePresence>
            </div>
            {s.step !== 'ficha' && (
              <footer className="border-t border-white/10 px-6 py-4">
                <button onClick={() => go(stepIndex + 1)} className="btn-primary w-full justify-between !py-3.5" style={{ background: 'var(--brand)' }}>
                  Próximo: {CHALET_STEPS[stepIndex + 1]?.label} <ChevronRight size={16} />
                </button>
              </footer>
            )}
          </aside>
        </div>

        <p className="mt-5 flex gap-2 text-[11px] leading-relaxed text-white/60">
          <Info size={14} className="mt-0.5 shrink-0" />
          Visualização paramétrica e valores ilustrativos da casa, sem o terreno, para orientar a conversa inicial. Áreas conforme
          pranchas comerciais, sujeitas ao projeto aprovado. Não constitui proposta comercial.
        </p>
      </div>
    </div>
  )
}

/** troca da luz da cena: Dia, Pôr do sol, Anoitecer e Noite */
export function MoodPicker({ mood, className = 'flex' }: { mood: MoodId; className?: string }) {
  return (
    <div className={`rounded-full border border-white/15 bg-ink/60 p-1 backdrop-blur-md ${className}`} role="radiogroup" aria-label="Luz da cena">
      {MOODS.map((m) => (
        <button key={m.id} type="button" role="radio" aria-checked={mood === m.id} title={m.name} aria-label={m.name} onClick={() => chaletStore.ui({ mood: m.id })} className={`relative grid h-11 w-11 place-items-center rounded-full transition-colors ${mood === m.id ? 'text-ink' : 'text-white/75 hover:text-white'}`}>
          {mood === m.id && <motion.span layoutId="mood-pill" className="absolute inset-0 rounded-full bg-paper" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />}
          <span className="relative">{MOOD_ICON[m.id]}</span>
        </button>
      ))}
    </div>
  )
}

const STEP_TITLES: Record<ChaletStepId, string> = {
  modelo: 'Escolha o projeto',
  silhueta: 'Escolha o formato do telhado',
  envelope: 'Escolha os materiais',
  esquadrias: 'Janelas e vidros',
  tecnologia: 'Conforto e lazer',
  identidade: 'Dê um nome e uma cor',
  ficha: 'Resumo da sua casa',
}

/* ------------------------------------------------------------------ */

export function StepBody({ step, s, e, code }: { step: ChaletStepId; s: ChaletState; e: ReturnType<typeof chaletEstimate>; code: string }) {
  const lay = useMemo(() => chaletLayout(e, activeTech(s)), [e, s])
  switch (step) {
    case 'modelo':
      return (
        <div className="space-y-6">
          <TerrainCard e={e} lay={lay} />
          {LINES.map((l) => (
            <div key={l.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold tracking-tight">Linha {l.name}</span>
                <span className="text-[11px] text-white/55">{l.id === 'chale' ? 'pé-direito duplo, vidro até a cumeeira' : 'volumes retos e balanço estrutural'}</span>
              </div>
              <div className="mt-3 space-y-2">
                {ALL_MODELS.filter((m) => m.line === l.id).map((m) => (
                  <ModelCard key={m.id} m={m} s={s} on={s.model === m.id} />
                ))}
              </div>
            </div>
          ))}
          <div>
            <span className="eyebrow text-white/60">Programa do {e.model.name}</span>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              {e.model.program.map((p) => (
                <li key={p} className="flex gap-2"><Check size={14} className="mt-0.5 shrink-0" style={{ color: 'var(--brand)', filter: 'brightness(1.6)' }} /> {p}</li>
              ))}
            </ul>
            <AreaTable e={e} />
          </div>
        </div>
      )

    case 'silhueta':
      return (
        <div className="space-y-3">
          {SILHOUETTES.filter((sl) => sl.line === s.line).map((sl) => (
            <Card key={sl.id} on={s.silhouette === sl.id} onClick={() => chaletStore.set({ silhouette: sl.id })}>
              <div className="flex items-center gap-4">
                <svg viewBox="0 0 100 64" className="h-14 w-20 shrink-0" aria-hidden>
                  {sl.line === 'chale' ? <SilhouetteGlyph knee={sl.knee} ridge={sl.ridge} /> : <BoxGlyph id={sl.id} />}
                </svg>
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">{sl.name}</span>
                    <Price perM2={sl.perM2} />
                  </div>
                  <p className="mt-1 text-xs text-white/55">{sl.detail}</p>
                </div>
              </div>
            </Card>
          ))}
          <Note>{s.line === 'chale' ? 'A silhueta redefine pórticos, oitões e cobertura' : 'A silhueta redefine a composição dos volumes e o balanço estrutural'} — a casa é remontada na cena.</Note>
        </div>
      )

    case 'envelope':
      return (
        <div className="space-y-7">
          <SwatchGroup title="Madeira de fora" list={CLADDINGS} value={s.cladding} onPick={(id) => chaletStore.set({ cladding: id })} />
          <SwatchGroup title="Telhado" list={ROOFS} value={s.roof} onPick={(id) => chaletStore.set({ roof: id })} metal />
          <SwatchGroup title="Pedra da lareira e da base da casa" list={STONES} value={s.stone} onPick={(id) => chaletStore.set({ stone: id })} />
        </div>
      )

    case 'esquadrias':
      return (
        <div className="space-y-7">
          <SwatchGroup title="Cor das janelas" list={FRAMES} value={s.frame} onPick={(id) => chaletStore.set({ frame: id })} metal />
          <SwatchGroup title="Vidro" list={GLASSES} value={s.glass} onPick={(id) => chaletStore.set({ glass: id })} glass />
          <Note>{s.line === 'chale' ? 'Fachada do piso à cumeeira com transoms alinhados ao mezanino (≈ 2,80 m).' : 'Panos de vidro do piso ao teto, modulados a cada ≈ 1,60 m.'}</Note>
        </div>
      )

    case 'tecnologia': {
      const act = activeTech(s)
      const idx = e.model.lots === 1 ? 0 : e.model.lots === 2 ? 1 : 2
      return (
        <ul className="divide-y divide-white/10">
          {TECH.map((t) => {
            const included = e.model.included.includes(t.id)
            const on = act.has(t.id)
            return (
              <li key={t.id}>
                <button onClick={() => chaletStore.toggleTech(t.id)} disabled={included} aria-pressed={on} className="flex w-full items-center gap-4 py-3.5 text-left disabled:cursor-default">
                  <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${on ? '' : 'bg-white/15'}`} style={on ? { background: 'var(--brand)' } : undefined}>
                    <motion.span className="absolute top-1 h-4 w-4 rounded-full bg-paper" animate={{ left: on ? 20 : 4 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.4 }} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium">{t.name}</span>
                      <span className="tabular-nums text-[11px] text-white/60">{included ? 'de série' : `+ ${compactBrl(t.price[idx])}`}</span>
                    </span>
                    <span className="block text-xs text-white/60">{t.detail} <span className="text-white/60">({techSpec(t, e.model)})</span></span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )
    }

    case 'identidade':
      return (
        <div className="space-y-7">
          <div>
            <label className="eyebrow text-white/60" htmlFor="brand-name">Nome do projeto</label>
            <input
              id="brand-name"
              value={s.brandName}
              maxLength={22}
              onChange={(ev) => chaletStore.set({ brandName: sanitizeBrand(ev.target.value) })}
              className="mt-2 w-full border-b border-white/20 bg-transparent py-2.5 text-xl font-semibold tracking-tight outline-none focus:border-white"
              placeholder="Ex.: Refúgio da Serra"
            />
          </div>
          <div>
            <span className="eyebrow text-white/60">Cor de assinatura</span>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {BRAND_ACCENTS.map((a) => (
                <button key={a.color} onClick={() => chaletStore.set({ brandColor: a.color })} title={a.name} aria-label={a.name} aria-pressed={s.brandColor.toLowerCase() === a.color.toLowerCase()} className={`h-11 w-11 rounded-full border-2 transition-transform hover:scale-110 ${s.brandColor.toLowerCase() === a.color.toLowerCase() ? 'border-paper' : 'border-transparent'}`} style={{ background: a.color }} />
              ))}
              <label className="relative h-11 w-11 cursor-pointer overflow-hidden rounded-full border-2 border-dashed border-white/40" title="Cor personalizada">
                <span className="sr-only">Cor personalizada</span>
                <input type="color" value={s.brandColor} onChange={(ev) => chaletStore.set({ brandColor: ev.target.value })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                <span className="absolute inset-1 rounded-full" style={{ background: 'conic-gradient(#e44,#ec4,#4c6,#4ae,#a4e,#e44)' }} />
              </label>
            </div>
          </div>
          {/* prévia da placa */}
          <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="grid h-24 w-16 shrink-0 place-items-center rounded-md bg-gradient-to-b from-[#202326] to-[#141618]" style={{ borderTop: `4px solid ${s.brandColor}` }}>
              <span className="grid h-9 w-9 place-items-center border border-white/80 text-sm font-semibold">{monogram(s.brandName)}</span>
            </div>
            <div className="text-xs text-white/55">
              <div className="text-sm font-semibold uppercase tracking-[0.12em] text-white">{s.brandName || 'Modular Swiss'}</div>
              Totem de entrada, placa e ficha técnica assumem a identidade do empreendimento — co-branding com a Modular Swiss.
            </div>
          </div>
          <div>
            <span className="eyebrow text-white/60">Temperatura da luz</span>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {LEDS.map((l) => (
                <Card key={l.id} on={s.led === l.id} onClick={() => chaletStore.set({ led: l.id })} compact>
                  <span className="mb-2 block h-1.5 rounded-full" style={{ background: l.color, boxShadow: `0 0 14px ${l.color}` }} />
                  <span className="text-[11px]">{l.name}</span>
                </Card>
              ))}
            </div>
          </div>
          <div>
            <span className="eyebrow text-white/60">Paisagismo</span>
            <div className="mt-3 space-y-2">
              {LANDSCAPES.map((l) => (
                <Card key={l.id} on={s.landscape === l.id} onClick={() => chaletStore.set({ landscape: l.id })}>
                  <div className="flex items-baseline justify-between gap-2"><span className="text-sm font-medium">{l.name}</span><Price fixed={l.fixed} /></div>
                  <p className="mt-1 text-xs text-white/60">{l.detail}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )

    case 'ficha':
      return (
        <div>
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <div className="h-1.5" style={{ background: 'var(--brand)' }} />
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="eyebrow !text-xs text-white/60">{s.brandName || 'Modular Swiss'}</span>
                  <div className="mt-1 text-xl font-semibold tracking-tight">{e.model.name}</div>
                  <div className="text-xs text-white/60">{s.site?.own ? e.lot.label : s.site ? `${e.terrain.name}, ${e.lot.label}` : e.terrain.name}, {e.lot.size}, formato {e.silhouette.name}</div>
                </div>
                <SwissCross className="h-4 w-4" />
              </div>
              <div className="mt-1 font-mono text-[11px] tracking-[0.16em] text-white/60">{code}</div>
              <dl className="mt-5 space-y-2 text-xs">
                {e.items.map((it, i) => (
                  <div key={i} className="flex items-baseline justify-between gap-3 border-b border-dashed border-white/10 pb-2">
                    <dt className="min-w-0"><span className="text-white/60">{it.group}: </span><span className="text-white/80">{it.name}</span></dt>
                    <dd className="shrink-0 tabular-nums text-white/70">{it.included ? 'série' : it.value ? brl(it.value) : 'incluso'}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-3 pb-1">
                  <dt className="text-white/60">Fundação, transporte e içamento</dt>
                  <dd className="tabular-nums text-white/70">{brl(e.site)}</dd>
                </div>
              </dl>
              <div className="mt-4 rounded-xl bg-white/[0.05] p-4">
                <span className="eyebrow !text-xs text-white/60">Faixa de investimento</span>
                <div className="mt-1 text-2xl font-semibold tracking-tight">{compactBrl(e.low)} – {compactBrl(e.high)}</div>
                <div className="mt-1 text-xs text-white/60">≈ {brl(Math.round(e.total / e.model.built))}/m² construído, {e.weeks} semanas do contrato às chaves</div>
              </div>
              <AreaTable e={e} />
            </div>
          </div>
          <div className="mt-5 grid gap-2">
            <SendStudy doc={chaletDoc(s)} brand="var(--brand)" />
            <button onClick={() => chaletStore.reset()} className="btn-ghost min-h-11 justify-center !py-3 text-white/80"><RotateCcw size={14} aria-hidden /> Recomeçar</button>
          </div>
        </div>
      )
  }
}

function AreaTable({ e }: { e: ReturnType<typeof chaletEstimate> }) {
  const m = e.model
  const fmt = (v: number | null) => (v ? `≈ ${v} m²` : 'a validar')
  const rows: [string, string, boolean?][] = [
    [`Terreno (${e.lot.size})`, `${e.lot.area.toLocaleString('pt-BR')} m²${e.lot.verified ? '' : ' *'}`],
    ['Pavimento térreo', fmt(m.ground)],
    [m.upperLabel, fmt(m.upper)],
    ['Área construída', `≈ ${m.built} m²`, true],
    ['Deck / gourmet', `≈ ${m.deck} m²`],
    ['Taxa de ocupação', e.occupancy ? `≈ ${e.occupancy}%` : 'a validar'],
    ['Altura total', m.height ? `≈ ${m.height.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} m` : 'a definir'],
  ]
  return (
    <div className="mt-5">
      <span className="eyebrow text-white/60">Quadro de áreas (referência)</span>
      <table className="mt-2 w-full text-xs">
        <tbody>
          {rows.map(([k, v, hl]) => (
            <tr key={k} className={`border-b border-white/10 ${hl ? 'text-white' : 'text-white/65'}`}>
              <td className="py-1.5">{hl ? <strong>{k}</strong> : k}</td>
              <td className="py-1.5 text-right tabular-nums">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SwatchGroup<T extends string>({ title, list, value, onPick, metal, glass }: { title: string; list: Swatched<T>[]; value: T; onPick: (id: T) => void; metal?: boolean; glass?: boolean }) {
  const cur = list.find((x) => x.id === value)!
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="eyebrow text-white/60">{title}</span>
        <Price perM2={cur.perM2} fixed={cur.fixed} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {list.map((o) => {
          const on = o.id === value
          return (
            <button key={o.id} onClick={() => onPick(o.id)} aria-pressed={on} title={o.name} aria-label={o.name} className="group relative">
              <span
                className={`block h-14 w-14 rounded-2xl border-2 transition-all duration-300 group-hover:scale-105 ${on ? 'border-paper' : 'border-white/10'}`}
                style={{
                  background: glass
                    ? `linear-gradient(135deg, ${o.color}cc, ${o.color2} 60%, #ffffff55)`
                    : metal
                      ? `linear-gradient(135deg, ${o.color2}, ${o.color} 45%, #ffffff40 55%, ${o.color2})`
                      : `repeating-linear-gradient(90deg, ${o.color} 0 7px, ${o.color2} 7px 8px)`,
                }}
              />
              {on && <motion.span layoutId={`sw-${title}`} className="absolute -bottom-1.5 left-1/2 h-1 w-5 -translate-x-1/2 rounded-full bg-paper" />}
            </button>
          )
        })}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cur.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="mt-3">
          <div className="text-sm font-medium">{cur.name}</div>
          <p className="text-xs text-white/60">{cur.detail}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function SilhouetteGlyph({ knee, ridge }: { knee: number; ridge: number }) {
  const W = 70
  const x0 = 15
  const base = 58
  const k = base - knee * 6
  const rx = x0 + W / 2 + ridge * W
  const rh = 8
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <path d={`M${x0 - 6} ${k + 4} L${rx} ${rh} L${x0 + W + 6} ${k + 4}`} strokeWidth="3" />
      <path d={`M${x0} ${base} V${k} L${rx} ${rh + 3} L${x0 + W} ${k} V${base} Z`} fill="currentColor" fillOpacity="0.08" />
      <path d={`M${x0} ${base - 22} H${x0 + W}`} strokeOpacity="0.4" strokeDasharray="2 3" />
    </g>
  )
}

function BoxGlyph({ id }: { id: string }) {
  const boxes: [number, number, number, number][] =
    id === 'patio' ? [[12, 34, 40, 24], [52, 46, 34, 12], [12, 12, 40, 22]] : id === 'escalonado' ? [[10, 34, 80, 24], [14, 14, 46, 20]] : [[10, 34, 70, 24], [24, 12, 66, 22]]
  return (
    <g fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.6">
      {boxes.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} />)}
      <path d="M4 58 H96" strokeOpacity="0.4" />
    </g>
  )
}

/** resumo do terreno no topo da etapa Projeto: de onde vêm as medidas e como trocar */
const IMPLANT_TONE: Record<ImplantLevel, string> = { recuos: '#8fd0a8', divisa: '#cfd89a', lote: '#f2c46d', excede: '#f0a49e' }
const IMPLANT_SHORT: Record<ImplantLevel, string> = {
  recuos: 'Implantada dentro dos recuos',
  divisa: 'Laterais abaixo do recuo de estudo',
  lote: 'Cabe só sem os recuos de estudo',
  excede: 'Passa das divisas do terreno',
}

function TerrainCard({ e, lay }: { e: ReturnType<typeof chaletEstimate>; lay: ChaletLayout }) {
  const lot = e.lot
  const imp = lay.implant.level
  const c = clearances(lay)
  const own = e.terrain.id === 'proprio'
  const where = own ? (lot.real ? e.terrain.kind : 'Terreno próprio') : e.terrain.name
  const source = lot.real ? (own ? 'medidas informadas por você' : 'lote escolhido no mapa') : own ? 'informe as medidas para um estudo exato' : 'lote-padrão, escolha o seu no mapa'
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="eyebrow !text-xs text-white/60">Terreno</span>
          <div className="mt-1 truncate font-semibold tracking-tight">{where}</div>
          <div className="text-xs text-white/65">
            {lot.real && !own ? `${lot.label}, ` : ''}
            {lot.size}, {lot.area.toLocaleString('pt-BR')} m²
          </div>
          <div className={`mt-1 flex items-center gap-1.5 text-[11px] ${lot.real || lot.verified ? 'text-white/55' : 'text-amber-200/85'}`}>
            {lot.real || lot.verified ? <Check size={12} aria-hidden /> : <AlertTriangle size={12} aria-hidden />} {source}
          </div>
        </div>
        <a href="#etapa-terreno" className="min-h-11 shrink-0 rounded-full border border-white/15 px-3.5 py-2.5 text-xs text-white/85 transition-colors hover:border-white/40">
          {lot.real ? 'Alterar' : own ? 'Informar' : 'Escolher lote'}
        </a>
      </div>
      <button
        type="button"
        onClick={() => chaletStore.ui({ plan: true, exploded: false })}
        className="mt-3 flex w-full items-center gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-left transition-colors hover:border-white/30"
      >
        <ImplantGlyph lay={lay} />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium" style={{ color: IMPLANT_TONE[imp] }}>{IMPLANT_SHORT[imp]}</span>
          <span className="block text-[11px] leading-snug text-white/60">
            {imp === 'excede' ? 'O estudo técnico ajusta o projeto ou soma lotes' : `Frente ${fm(c.frente)}, fundos ${fm(c.fundos)}, laterais ${fm(c.esquerda)} e ${fm(c.direita)}`}
            {imp !== 'excede' && lay.yardNotes.length > 0 && <span className="block text-white/50">Lazer adaptado: {lay.yardNotes.join('; ')}</span>}
          </span>
        </span>
        <LandPlot size={15} className="shrink-0 text-white/60" aria-hidden />
        <span className="sr-only">Ver a implantação no terreno</span>
      </button>
    </div>
  )
}

const fm = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m`

/** planta mínima: o contorno real do terreno, a faixa dos recuos e a casa onde ela foi implantada */
function ImplantGlyph({ lay }: { lay: ChaletLayout }) {
  const { site, implant, body } = lay
  const xs = site.hull.map((p) => p[0])
  const zs = site.hull.map((p) => p[1])
  const x0 = Math.min(...xs)
  const z1 = Math.max(...zs)
  const k = Math.min(40 / site.w, 40 / site.d)
  // planta com a rua embaixo: x da cena → x do svg; z (rua em z máximo) → y crescente para baixo
  const pt = (x: number, z: number) => `${(2 + (x - x0) * k + (40 - site.w * k) / 2).toFixed(1)},${(2 + (z1 - z) * k + (40 - site.d * k) / 2).toFixed(1)}`
  const poly = (p: [number, number][]) => p.map(([x, z]) => pt(x, z)).join(' ')
  const [ax, az] = implant.at
  return (
    <svg viewBox="0 0 44 44" className="h-11 w-11 shrink-0" aria-hidden>
      <polygon points={poly(site.hull)} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.55)" strokeWidth={1} strokeLinejoin="round" />
      {implant.guide && <polygon points={poly(implant.guide)} fill="none" stroke="#E8C07A" strokeWidth={0.8} strokeDasharray="1.6 1.2" />}
      <polygon
        points={poly([[body.x0 + ax, body.z0 + az], [body.x1 + ax, body.z0 + az], [body.x1 + ax, body.z1 + az], [body.x0 + ax, body.z1 + az]])}
        fill="var(--brand)"
        style={{ filter: 'brightness(1.5)' }}
      />
    </svg>
  )
}

const FIT_TONE: Record<Fit['kind'], string> = { cabe: '#8fd0a8', ajuste: '#f2c46d', pequeno: '#f0a49e' }

/** cartão de um projeto da coleção, com o encaixe no terreno atual */
function ModelCard({ m, s, on }: { m: ChaletModel; s: ChaletState; on: boolean }) {
  const est = chaletEstimate({ ...s, model: m.id, line: m.line })
  const lot = est.lot
  const need = modelNeed(m)
  return (
    <Card on={on} onClick={() => chaletStore.pickModel(m.id)}>
      <div className="flex items-start gap-3">
        <FitGlyph lot={lot} need={need} on={on} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-semibold tracking-tight">{m.name}</span>
            <span className="shrink-0 tabular-nums text-xs text-white/70">a partir de {compactBrl(est.low)}</span>
          </div>
          <div className="text-xs text-white/60">{m.built} m², {roomsText(m)}, pede {need.w} × {need.d} m</div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px]" style={{ color: FIT_TONE[lot.fit.kind] }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: FIT_TONE[lot.fit.kind] }} aria-hidden />
            {lot.real || s.terrain === 'proprio' ? lot.fit.label : `Ocupa ${lot.label.replace(/ de .*/, '')}`}
          </div>
        </div>
      </div>
    </Card>
  )
}

/**
 * Medidor de encaixe: o retângulo do terreno em escala com a pegada mínima do projeto encostada aos fundos.
 * O que passa das divisas aparece em vermelho — leitura imediata, sem depender só de cor (há o rótulo ao lado).
 */
function FitGlyph({ lot, need, on }: { lot: LotInfo; need: { w: number; d: number }; on: boolean }) {
  const W = 46
  const H = 40
  const k = Math.min((W - 4) / Math.max(lot.w, need.w), (H - 4) / Math.max(lot.d, need.d))
  const lw = lot.w * k
  const ld = lot.d * k
  const nw = Math.min(need.w, lot.w) * k
  const nd = Math.min(need.d, lot.d) * k
  const over = need.w > lot.w + 0.3 || need.d > lot.d + 0.3
  const x0 = (W - lw) / 2
  const y0 = (H - ld) / 2
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-10 w-12 shrink-0" aria-hidden>
      <rect x={x0} y={y0} width={lw} height={ld} rx={1.5} fill="none" stroke={on ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.35)'} strokeDasharray="2 1.5" />
      <rect x={x0 + (lw - nw) / 2} y={y0} width={nw} height={nd} rx={1} fill="var(--brand)" style={{ filter: 'brightness(1.5)' }} opacity={on ? 1 : 0.7} />
      {over && (
        <rect
          x={(W - need.w * k) / 2}
          y={y0}
          width={need.w * k}
          height={need.d * k}
          rx={1}
          fill="none"
          stroke="#f0a49e"
          strokeWidth={1.2}
        />
      )}
    </svg>
  )
}

function Card({ on, onClick, children, compact }: { on: boolean; onClick: () => void; children: ReactNode; compact?: boolean }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`relative w-full overflow-hidden rounded-2xl border text-left transition-all duration-300 ${compact ? 'p-3' : 'p-4'} ${on ? 'border-paper/70 bg-white/[0.07]' : 'border-white/10 hover:border-white/30 hover:bg-white/[0.03]'}`}>
      {children}
    </button>
  )
}

function Price({ perM2, fixed }: { perM2?: number; fixed?: number }) {
  const txt = perM2 ? `+ ${brl(perM2)}/m²` : fixed ? `+ ${compactBrl(fixed)}` : 'incluso'
  return <span className="shrink-0 tabular-nums text-[11px] text-white/55">{txt}</span>
}

function Note({ children }: { children: ReactNode }) {
  return <p className="flex gap-2 pt-2 text-[11px] leading-relaxed text-white/60"><Info size={13} className="mt-0.5 shrink-0" /> {children}</p>
}

function Tool({ children, label, onClick, active, className = '' }: { children: ReactNode; label: string; onClick: () => void; active?: boolean; className?: string }) {
  return (
    <button onClick={onClick} title={label} aria-label={label} aria-pressed={active} className={`grid h-11 w-11 place-items-center rounded-full border backdrop-blur-md transition-colors ${active ? 'border-paper bg-paper text-ink' : 'border-white/15 bg-ink/60 text-white/80 hover:border-white/40 hover:text-white'} ${className}`}>
      {children}
    </button>
  )
}

function RailBtn({ children, label, onClick, primary }: { children: ReactNode; label: string; onClick: () => void; primary?: boolean }) {
  return (
    <button onClick={onClick} aria-label={label} className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-colors ${primary ? 'border-paper bg-paper text-ink hover:bg-white' : 'border-white/15 bg-ink/60 text-white/80 hover:border-white/40'}`}>
      {children}
    </button>
  )
}

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <span className="eyebrow block !text-xs text-white/60">{label}</span>
      <span className="relative mt-1 flex items-center gap-1 text-sm font-semibold tracking-tight md:text-xl">{children}</span>
    </div>
  )
}

function AnimatedBrl({ value }: { value: number }) {
  const mv = useMotionValue(value)
  const spring = useSpring(mv, { stiffness: 90, damping: 22 })
  const text = useTransform(spring, (v) => compactBrl(Math.round(v / 1000) * 1000))
  useEffect(() => mv.set(value), [mv, value])
  return <motion.span className="tabular-nums">{text}</motion.span>
}

/** chip de variação de preço — feedback imediato de cada escolha */
function Delta({ value }: { value: number }) {
  const prev = useRef(value)
  const [diff, setDiff] = useState<{ v: number; k: number } | null>(null)
  useEffect(() => {
    const d = value - prev.current
    prev.current = value
    if (Math.abs(d) < 500) return
    setDiff({ v: d, k: Date.now() })
    const id = setTimeout(() => setDiff(null), 2200)
    return () => clearTimeout(id)
  }, [value])
  return (
    <AnimatePresence>
      {diff && (
        <motion.span key={diff.k} initial={{ opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} className={`absolute -top-7 left-0 rounded-full px-2 py-0.5 tabular-nums text-[10px] ${diff.v > 0 ? 'bg-paper text-ink' : 'bg-accent-light text-ink'}`}>
          {diff.v > 0 ? '+' : '−'} {compactBrl(Math.abs(diff.v))}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

/** varredura de luz sobre o palco a cada mudança — o "reveal" de showroom */
function Sweep({ k }: { k: string }) {
  return (
    <AnimatePresence>
      <motion.div
        key={k}
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-1/3"
        style={{ background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.07), transparent)' }}
        initial={{ left: '-35%' }}
        animate={{ left: '110%' }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.1, ease: EASE }}
      />
    </AnimatePresence>
  )
}
