import { AnimatePresence, motion } from 'motion/react'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { CHALET_MODELS, DEVELOPMENTS, LINES, QUADRADO_MODELS, modelNeed, roomsLabel, SILHOUETTES, type ChaletModel, type LineId } from '../data/chalets'
import { CHALET_DEFAULT, chaletEstimate, chaletStore } from '../lib/chalet'
import { compactBrl } from '../lib/site'
import { EASE } from '../lib/motion'
import { SectionLabel, SplitTitle } from './Primitives'

/** Fotografia de cada modelo: renders da Linha Chalés e fachadas do Bougainvillea (Linha Quadrados). */
const PHOTO: Record<ChaletModel['id'], { src: string; small: string; alt: string }> = {
  refugio: { src: '/images/chales/chale-refugio.webp', small: '/images/chales/chale-refugio-640.webp', alt: 'Chalé Refúgio ao entardecer: fachada em A de vidro e madeira, chaminé de pedra e piscina elevada' },
  ampliado: { src: '/images/chales/chale-ampliado.webp', small: '/images/chales/chale-ampliado-640.webp', alt: 'Chalé Ampliado: volume central em A com pé-direito duplo, alas laterais e piscina' },
  resort: { src: '/images/chales/chale-resort.webp', small: '/images/chales/chale-resort-640.webp', alt: 'Chalé Resort em quatro lotes: volume em A, alas envidraçadas, fogo de chão e piscina de borda infinita' },
  'q-padrao': { src: '/images/empreendimentos/bougainville/padrao-fachada.webp', small: '/images/empreendimentos/bougainville/padrao-fachada.webp', alt: 'Residência Padrão em dois pavimentos, steel frame com revestimento grafite, madeira e pedra' },
  'q-dupla': { src: '/images/empreendimentos/bougainville/dupla-fachada.webp', small: '/images/empreendimentos/bougainville/dupla-fachada.webp', alt: 'Residência Dupla com volume superior em balanço e garagem para três carros' },
  'q-esquina': { src: '/images/empreendimentos/bougainville/esquina-fachada.webp', small: '/images/empreendimentos/bougainville/esquina-fachada.webp', alt: 'Residência Esquina em quatro lotes, com piscina e paisagismo' },
}

const LINE_ORDER = (['chale', 'quadrado'] as const).map((id) => LINES.find((l) => l.id === id)!)
const BY_LINE: Record<LineId, ChaletModel[]> = { chale: CHALET_MODELS, quadrado: QUADRADO_MODELS }

/** Mesmo cálculo do configurador, na configuração de referência da linha: o valor do card é o valor que o cliente encontra ao abrir. */
function fromPrice(m: ChaletModel) {
  const silhouette = SILHOUETTES.find((x) => x.line === m.line)!.id
  return chaletEstimate({ ...CHALET_DEFAULT, line: m.line, model: m.id, silhouette })
}

/** onde o projeto pode ser construído: todos os empreendimentos e o terreno do cliente, a partir da pegada mínima */
const PLACES = `${DEVELOPMENTS.map((d) => d.name).join(', ')} ou seu terreno`
const availability = (m: ChaletModel) => {
  const need = modelNeed(m)
  return `Terreno a partir de ${need.w} × ${need.d} m (${need.area} m²): ${PLACES}.`
}

function open(m: ChaletModel) {
  chaletStore.openModel(m.id)
}

export default function Collection() {
  const [line, setLine] = useState<LineId>('chale')
  const tabsId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const models = BY_LINE[line]

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next: LineId = line === 'chale' ? 'quadrado' : 'chale'
    setLine(next)
    document.getElementById(`${tabsId}-${next}`)?.focus()
  }

  const pick = (id: LineId) => {
    setLine(id)
    listRef.current?.scrollTo({ left: 0 })
  }

  return (
    <section id="colecao" className="bg-paper py-24 md:py-28">
      <div className="container-x">
        <SectionLabel>Coleção</SectionLabel>
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <h2 className="display text-[clamp(40px,6.5vw,104px)] lg:col-span-7">
            <SplitTitle lines={['Uma casa para', 'cada terreno.']} />
          </h2>
          <div className="lg:col-span-5">
            <p className="max-w-md text-ink/70">
              Seis projetos em duas linhas, disponíveis no Bougainvillea, no Alto Bellevue ou no seu terreno. Compare as casas na mesma
              escala e abra a que quiser no configurador, já nas medidas do seu lote.
            </p>
            <div role="tablist" aria-label="Linha de produto" onKeyDown={onKey} className="mt-6 inline-grid grid-cols-2 rounded-2xl bg-paper-2 p-1">
              {LINE_ORDER.map((l) => {
                const on = l.id === line
                return (
                  <button
                    key={l.id}
                    id={`${tabsId}-${l.id}`}
                    role="tab"
                    type="button"
                    aria-selected={on}
                    aria-controls={`${tabsId}-painel`}
                    tabIndex={on ? 0 : -1}
                    onClick={() => pick(l.id)}
                    className={`relative flex min-h-12 items-center gap-3 rounded-xl px-5 text-sm font-medium transition-colors ${on ? 'text-paper' : 'text-ink/70 hover:text-ink'}`}
                  >
                    {on && <motion.span layoutId={`${tabsId}-pill`} className="absolute inset-0 rounded-xl bg-ink" transition={{ duration: 0.45, ease: EASE }} />}
                    <LineGlyph line={l.id} />
                    <span className="relative">{l.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div id={`${tabsId}-painel`} role="tabpanel" aria-labelledby={`${tabsId}-${line}`}>
          <p className="sr-only" aria-live="polite">{LINES.find((l) => l.id === line)!.detail}</p>
          <div
            ref={listRef}
            className="no-scrollbar -mx-5 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 md:mx-0 md:grid md:snap-none md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {models.map((m, i) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: EASE, delay: i * 0.05 }}
                  className="w-[84%] shrink-0 snap-start sm:w-[60%] md:w-auto"
                >
                  <ModelPlate m={m} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <p className="mt-3 text-xs text-stone md:hidden">Deslize para ver os {models.length} modelos.</p>
        </div>

        <div className="mt-14 flex flex-col gap-5 rounded-[24px] bg-ink px-6 py-7 text-paper md:flex-row md:items-center md:justify-between md:px-10">
          <p className="max-w-xl text-lg leading-snug tracking-tight">
            Já tem um lote em vista ou um terreno seu? Informe onde vai construir e veja quais projetos cabem nas medidas reais.
          </p>
          <a href="#etapa-terreno" className="btn shrink-0 justify-center bg-paper text-ink hover:bg-white">
            Ver o que cabe no meu terreno
          </a>
        </div>
        <p className="mt-5 max-w-3xl text-xs leading-relaxed text-stone">
          * Estimativa ilustrativa da casa na configuração de referência de cada linha, sem o terreno e sem projetos complementares. O valor final depende dos acabamentos escolhidos no configurador e da validação técnica.
        </p>
      </div>
    </section>
  )
}

function ModelPlate({ m }: { m: ChaletModel }) {
  const e = fromPrice(m)
  const photo = PHOTO[m.id]
  const noun = m.line === 'chale' ? 'este chalé' : 'esta residência'
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[24px] bg-white ring-1 ring-ink/8">
      <div className="relative aspect-[8/5] overflow-hidden bg-paper-2">
        <img
          src={photo.small}
          srcSet={`${photo.small} 640w, ${photo.src} 1280w`}
          sizes="(min-width: 768px) 33vw, 84vw"
          alt={photo.alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-swiss group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col p-6 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-[28px] font-semibold leading-none tracking-[-0.035em] md:text-[32px]">{m.name}</h3>
            <p className="mt-2 text-sm text-ink/65">{m.tagline}</p>
          </div>
          <p className="shrink-0 text-right leading-none">
            <span className="text-[28px] font-semibold tracking-[-0.04em] md:text-[32px]">{m.built}</span>
            <span className="ml-1 text-sm text-ink/75">m²</span>
          </p>
        </div>

        <LotPlan m={m} />

        <dl className="grid grid-cols-[0.7fr_1fr_1.1fr] gap-2 whitespace-nowrap border-y border-ink/10 py-4 text-sm">
          <div>
            <dt className="text-xs text-stone">{roomsLabel(m)}</dt>
            <dd className="mt-1 font-semibold">{m.suites}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone">Obra</dt>
            <dd className="mt-1 font-semibold">{e.weeks} semanas</dd>
          </div>
          <div>
            <dt className="text-xs text-stone">A partir de*</dt>
            <dd className="mt-1 font-semibold">{compactBrl(e.low)}</dd>
          </div>
        </dl>

        <ul className="mt-4 space-y-1.5 text-sm text-ink/75">
          {m.program.filter((p) => !/su[ií]te|dormit/i.test(p)).slice(0, 3).map((p) => <li key={p}>{p}</li>)}
        </ul>
        <p className="mt-4 text-xs text-stone">{availability(m)}</p>

        <a
          href="#configurador"
          onClick={() => open(m)}
          className="relative mt-6 flex min-h-12 items-center justify-center rounded-full bg-accent px-5 text-sm font-medium text-white transition-colors hover:bg-ink md:mt-auto"
        >
          Personalizar {noun}
          <span className="sr-only">: {m.name}</span>
        </a>
      </div>
    </article>
  )
}

/**
 * Implantação esquemática na MESMA escala para todos os modelos (lote de 10 × 20 m do Bougainvillea):
 * o cliente compara o tamanho real de 1, 2 e 4 lotes sem ler um número.
 */
function LotPlan({ m }: { m: ChaletModel }) {
  const LOT_W = 10, LOT_D = 20, S = 3.6 // px por metro
  const W = m.lots * LOT_W
  const g = m.geo
  const wingW = g.wings.reduce((a, w) => a + w.w, 0)
  const houseW = Math.min(W - 1, g.frameW + wingW)
  const x0 = (W - houseW) / 2
  const rear = 2.5
  const pool = { w: Math.min(g.pool[1], W - 2), d: Math.min(g.pool[0], 5) }
  const houseD = Math.min(g.frameL, LOT_D - rear - pool.d - 3)
  const k = houseW / (g.frameW + wingW) // encaixa a projeção no lote quando a ficha ocupa a testada inteira
  const blocks: { x: number; w: number; d: number }[] = []
  let x = x0
  const half = g.wings.length / 2
  g.wings.slice(0, half).forEach((w) => { blocks.push({ x, w: w.w * k, d: Math.min(w.l, houseD) }); x += w.w * k })
  blocks.push({ x, w: g.frameW * k, d: houseD }); x += g.frameW * k
  g.wings.slice(half).forEach((w) => { blocks.push({ x, w: w.w * k, d: Math.min(w.l, houseD) }); x += w.w * k })
  const poolY = rear + houseD + 1.5
  const vbW = 40 * S + 2
  return (
    <figure className="my-5">
      <svg viewBox={`-1 -1 ${vbW} ${LOT_D * S + 2}`} className="h-auto w-[64%]" role="img" aria-label={`Implantação esquemática em ${m.lots} ${m.lots > 1 ? 'lotes' : 'lote'} de 10 por 20 metros`}>
        {Array.from({ length: m.lots }, (_, i) => (
          <rect key={i} x={i * LOT_W * S} y={0} width={LOT_W * S} height={LOT_D * S} fill="none" stroke="#1A1D1F" strokeOpacity={0.35} strokeWidth={0.8} strokeDasharray={i === 0 ? undefined : '2 2'} />
        ))}
        <rect x={0} y={0} width={W * S} height={LOT_D * S} fill="none" stroke="#1A1D1F" strokeWidth={1} />
        {blocks.map((b, i) => (
          <rect key={i} x={b.x * S} y={rear * S} width={b.w * S} height={b.d * S} fill="#2E4B3F" fillOpacity={i === Math.floor(blocks.length / 2) ? 1 : 0.7} />
        ))}
        <rect x={((W - pool.w) / 2) * S} y={poolY * S} width={pool.w * S} height={pool.d * S} fill="#7FB4C7" />
      </svg>
      <figcaption className="mt-2 text-xs text-stone">
        Pegada mínima de {m.lotSize}, {m.lots} {m.lots > 1 ? 'lotes' : 'lote'} no Bougainvillea
      </figcaption>
    </figure>
  )
}

/** Pictogramas próprios das linhas: oitão em A (Chalés) e volume ortogonal em balanço (Quadrados). */
function LineGlyph({ line }: { line: LineId }) {
  return (
    <svg viewBox="0 0 22 16" className="relative h-4 w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      {line === 'chale'
        ? <><path d="M2 15 11 2l9 13" /><path d="M6.5 15V9.5h9V15" /></>
        : <><path d="M2 15V8h11v7" /><path d="M7 8V3h13v6h-7" /></>}
    </svg>
  )
}
