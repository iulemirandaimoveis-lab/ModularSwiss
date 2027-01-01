import { useEffect, useState, type CSSProperties } from 'react'
import { LandPlot, Layers } from 'lucide-react'
import SceneSlot from '../components/SceneSlot'
import SendStudy from '../components/SendStudy'
import ReservePanel from '../components/ReservePanel'
import { MoodPicker, StepBody } from '../components/ChaletAtelier'
import { PROCESS } from '../data/content'
import { CHALET_LAYERS, type ChaletStepId } from '../data/chalets'
import { getDevelopment } from '../data/developments'
import { activeTech, buildCode, chaletEstimate, chaletStore, useChalet } from '../lib/chalet'
import { chaletLayout, clearanceText, clearances } from '../lib/chaletLayout'
import type { ChapterId } from '../lib/presentation'
import { RESERVATIONS_ENABLED, useReservations } from '../lib/reservations'
import { brl, compactBrl } from '../lib/site'
import { chaletDoc } from '../lib/studyShare'
import { FIT_TONE, H2 } from './ui'

const HOUSE = ['casa', 'como', 'investimento', 'proximo'] as const
type HouseId = (typeof HOUSE)[number]
// eslint-disable-next-line react-refresh/only-export-components -- guarda de tipo dos capítulos com palco 3D
export const isHouseChapter = (c: ChapterId): c is HouseId => (HOUSE as readonly string[]).includes(c)

const TABS: { id: ChaletStepId; label: string }[] = [
  { id: 'envelope', label: 'Materiais' },
  { id: 'esquadrias', label: 'Janelas' },
  { id: 'silhueta', label: 'Formato' },
  { id: 'tecnologia', label: 'Conforto' },
]

/** enquadramento de cada capítulo: a casa muda de ângulo, o palco é o mesmo */
const VIEW: Record<HouseId, { step: ChaletStepId; exploded: boolean }> = {
  casa: { step: 'modelo', exploded: false },
  como: { step: 'modelo', exploded: true },
  investimento: { step: 'ficha', exploded: false },
  proximo: { step: 'ficha', exploded: false },
}

export default function HouseChapter({ chapter }: { chapter: HouseId }) {
  const s = useChalet()
  const e = chaletEstimate(s)
  useEffect(() => {
    chaletStore.ui({ ...VIEW[chapter], plan: false })
  }, [chapter])

  return (
    <div className="flex h-full flex-col lg:flex-row" style={{ '--brand': s.brandColor } as CSSProperties}>
      <div className="relative h-[46%] shrink-0 lg:h-full lg:flex-1" data-no-swipe>
        <SceneSlot className="absolute inset-0" immersive />
        <div className="pointer-events-none absolute left-5 top-4 md:left-8 md:top-6">
          <div className="text-2xl font-semibold tracking-tight [text-shadow:0_1px_12px_rgb(0_0_0/0.55)] md:text-5xl">{e.model.name}</div>
          <div className="mt-1 text-sm text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]">{e.model.built} m², {e.terrain.name}</div>
        </div>
        <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2 md:bottom-6 md:left-8">
          <MoodPicker mood={s.mood} />
          <StageButton label="Por dentro" on={s.exploded} onClick={() => chaletStore.ui({ exploded: !s.exploded, plan: false })}><Layers size={18} aria-hidden /></StageButton>
          <StageButton label="No terreno" on={s.plan} onClick={() => chaletStore.ui({ plan: !s.plan, exploded: false })}><LandPlot size={18} aria-hidden /></StageButton>
        </div>
      </div>
      <aside tabIndex={0} className="min-h-0 flex-1 overflow-y-auto border-white/10 p-5 max-lg:border-t md:p-7 lg:w-[400px] lg:flex-none lg:border-l" aria-label="Detalhes da casa">
        {chapter === 'casa' && <Materials />}
        {chapter === 'como' && <HowItIsMade />}
        {chapter === 'investimento' && <Investment />}
        {chapter === 'proximo' && <NextStep />}
      </aside>
    </div>
  )
}

function StageButton({ label, on, onClick, children }: { label: string; on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`flex min-h-[52px] min-w-[52px] items-center justify-center gap-2 rounded-full border px-4 text-sm backdrop-blur-md ${on ? 'border-paper bg-paper text-ink' : 'border-white/15 bg-ink/60 text-white'}`}>
      {children} <span className="max-sm:sr-only">{label}</span>
    </button>
  )
}

function Materials() {
  const s = useChalet()
  const [tab, setTab] = useState<ChaletStepId>('envelope')
  return (
    <>
      <H2>A casa</H2>
      <div role="tablist" aria-label="O que personalizar" className="mt-5 grid grid-cols-4 rounded-2xl bg-white/[0.07] p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`pers-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls="pers-painel"
            onClick={() => {
              setTab(t.id)
              // a câmera vai até o que está sendo escolhido
              chaletStore.ui({ step: t.id, exploded: false, plan: false })
            }}
            className={`min-h-12 rounded-xl px-1 text-[13px] ${tab === t.id ? 'bg-paper font-medium text-ink' : 'text-white/80'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div id="pers-painel" role="tabpanel" aria-labelledby={`pers-${tab}`} className="mt-6">
        <StepBody step={tab} s={s} e={chaletEstimate(s)} code={buildCode(s)} />
      </div>
    </>
  )
}

function HowItIsMade() {
  const e = chaletEstimate(useChalet())
  return (
    <>
      <H2>Pronta em {e.weeks} semanas</H2>
      <p className="mt-3 text-white/80">A fundação é feita no lote enquanto a casa é fabricada. No terreno, só a montagem.</p>
      <ol className="mt-5 divide-y divide-white/10 border-y border-white/10">
        {PROCESS.map((p) => (
          <li key={p.n} className="py-3">
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-lg font-semibold">{p.title}</span>
              <span className="text-sm text-accent-light">{p.time}</span>
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-white/75">{p.text}</span>
          </li>
        ))}
      </ol>
      <h3 className="mt-6 text-lg font-semibold">As quatro partes da casa</h3>
      <ul className="mt-2 space-y-2 text-sm text-white/80">
        {CHALET_LAYERS.map((l) => <li key={l.id}><span className="font-medium text-white">{l.name}</span>: {l.detail}</li>)}
      </ul>
      <p className="mt-5 text-xs text-white/65">Cronograma de referência. O prazo desta casa depende do projeto aprovado e do terreno.</p>
    </>
  )
}

function Investment() {
  const s = useChalet()
  const e = chaletEstimate(s)
  const lay = chaletLayout(e, activeTech(s))
  const price = s.site?.price
  return (
    <>
      <p className="text-sm text-white/75">Investimento estimado na casa</p>
      <p className="mt-1 text-[clamp(28px,3.4vw,40px)] font-semibold leading-tight tracking-tight">{compactBrl(e.low)} a {compactBrl(e.high)}</p>
      <dl className="mt-5 divide-y divide-white/10 border-y border-white/10">
        <Row k="Prazo" v={`${e.weeks} semanas do contrato às chaves`} />
        <Row k="Área construída" v={`${e.model.built} m²`} />
        <Row k="Valor por m²" v={`≈ ${brl(Math.round(e.total / e.model.built))}`} />
        <Row k="Terreno" v={`${e.lot.size}, ${e.lot.area.toLocaleString('pt-BR')} m²${e.lot.real ? '' : ' (lote-padrão)'}`} />
        {price ? <Row k="Terreno, preço de tabela" v={brl(price)} /> : null}
        <Row k="Encaixe" v={<span style={{ color: FIT_TONE[e.lot.fit.kind] }}>{e.lot.fit.label}</span>} />
        {lay.implant.level !== 'excede' && <Row k="Afastamentos" v={clearanceText(clearances(lay))} />}
      </dl>
      <details className="mt-4">
        <summary className="flex min-h-12 cursor-pointer items-center font-medium">Ver a composição do valor</summary>
        <dl className="space-y-2 text-sm">
          {e.items.map((it, i) => (
            <div key={i} className="flex justify-between gap-3 text-white/80">
              <dt>{it.group}: {it.name}</dt>
              <dd className="shrink-0 tabular-nums">{it.included ? 'de série' : it.value ? brl(it.value) : 'incluso'}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-3 text-white/80"><dt>Fundação, transporte e içamento</dt><dd className="tabular-nums">{brl(e.site)}</dd></div>
        </dl>
      </details>
      <p className="mt-4 text-xs leading-relaxed text-white/65">
        Estimativa ilustrativa da casa, sem o terreno e sem projetos complementares. Não constitui proposta comercial: o valor final sai do estudo técnico.
      </p>
    </>
  )
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-5 py-3">
      <dt className="shrink-0 text-white/75">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  )
}

function NextStep() {
  const s = useChalet()
  const dev = s.site && !s.site.own ? getDevelopment(s.site.dev) : undefined
  return (
    <>
      <H2>Próximo passo</H2>
      <p className="mb-5 mt-3 text-white/80">Envie o estudo desta conversa com a casa, o terreno, o prazo e a faixa de investimento.</p>
      <SendStudy doc={chaletDoc(s)} brand="var(--color-accent)" />
      {RESERVATIONS_ENABLED && dev && s.site && <Reserve lot={s.site} devSlug={dev.slug} devName={dev.name} />}
    </>
  )
}

function Reserve({ lot, devSlug, devName }: { lot: NonNullable<ReturnType<typeof chaletStore.get>['site']>; devSlug: string; devName: string }) {
  const reservations = useReservations(devSlug, true)
  return (
    <section aria-label="Pré-reserva do lote" className="mt-5 rounded-3xl border border-white/10 bg-white/[0.04] p-5">
      <h3 className="font-semibold">Garantir o lote</h3>
      <ReservePanel lot={lot} devName={devName} onReserved={reservations.refresh} />
    </section>
  )
}
