import { motion } from 'motion/react'
import { ArrowUpRight, Box } from 'lucide-react'
import { MODELS, MODULE_TYPES, type ModuleKind } from '../data/content'
import { configStore } from '../lib/configurator'
import { configModeStore } from '../lib/configMode'
import { Reveal, SectionLabel, SplitTitle } from './Primitives'

export default function Collection() {
  return (
    <section id="colecao" className="bg-paper py-28">
      <div className="container-x">
        <SectionLabel n="04">Coleção</SectionLabel>
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <h2 className="display text-[clamp(44px,6.5vw,104px)] lg:col-span-8">
            <SplitTitle lines={['Pontos de partida,', <span key="b" className="text-stone">não limites.</span>]} />
          </h2>
          <p className="max-w-sm text-ink/65 lg:col-span-4">
            Três tipologias de referência que podem ser abertas no configurador e adaptadas ao seu terreno e programa.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-5 md:grid-cols-3">
          {MODELS.map((m, i) => (
            <Reveal key={m.id} delay={i * 0.1}>
              <motion.article
                whileHover="hover"
                className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-ink/10 bg-white"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-paper-2">
                  <motion.div variants={{ hover: { scale: 1.06, rotate: -1 } }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0 grid place-items-center">
                    <Isometric composition={m.composition} twoFloors={m.composition.length > 5} />
                  </motion.div>
                  <span className="eyebrow absolute left-5 top-5 rounded-full bg-white/80 px-3 py-1.5 backdrop-blur">{m.tagline}</span>
                  <span className="eyebrow absolute right-5 top-5 text-accent">0{i + 1}</span>
                </div>
                <div className="flex flex-1 flex-col p-7">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-4xl font-semibold tracking-[-0.04em]">{m.name}</h3>
                    <span className="font-mono text-sm text-stone">{m.area} m²</span>
                  </div>
                  <p className="mt-2 text-sm text-ink/70">{m.rooms}</p>
                  <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink/10 pt-5 text-sm">
                    <div>
                      <dt className="eyebrow !text-[9px] text-stone">A partir de*</dt>
                      <dd className="mt-1 font-semibold">{m.from}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow !text-[9px] text-stone">Módulos</dt>
                      <dd className="mt-1 font-semibold">{m.modules}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-xs leading-relaxed text-ink/70">{m.use}</p>
                  <a
                    href="#configurador"
                    onClick={() => { configModeStore.set('lote'); configStore.loadComposition(m.composition, m.composition.length > 5 ? 2 : 1) }}
                    className="mt-auto flex items-center justify-between border-t border-ink/10 pt-5 text-sm font-medium transition-colors group-hover:text-accent"
                  >
                    <span className="flex items-center gap-2"><Box size={15} /> Abrir no configurador</span>
                    <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                </div>
              </motion.article>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-stone">
          *Valores de referência, fachada Zermatt, sem terreno e sem projetos complementares específicos.
        </p>
      </div>
    </section>
  )
}

/** Desenho isométrico vetorial gerado a partir da composição de módulos */
function Isometric({ composition, twoFloors }: { composition: ModuleKind[]; twoFloors: boolean }) {
  const widthOf = (k: ModuleKind) => MODULE_TYPES.find((t) => t.kind === k)!.width
  const ground = twoFloors ? composition.filter((k) => k !== 'suite' && k !== 'studio') : composition
  const upper = twoFloors ? composition.filter((k) => k === 'suite' || k === 'studio') : []
  const U = 9
  const cos = Math.cos(Math.PI / 6)
  const iso = (x: number, y: number, z: number) => [(x - z) * cos * U, ((x + z) * 0.5 - y) * U] as const
  const boxes: { x: number; y: number; w: number; k: ModuleKind }[] = []
  let x = 0
  ground.forEach((k) => { boxes.push({ x, y: 0, w: widthOf(k), k }); x += widthOf(k) })
  const gw = x
  const uw = upper.reduce((a, k) => a + widthOf(k), 0)
  x = Math.max(0, gw - uw) / 2 + 1.5
  upper.forEach((k) => { boxes.push({ x, y: 3.1, w: widthOf(k), k }); x += widthOf(k) })

  const poly = (pts: (readonly [number, number])[]) => pts.map((p) => p.join(',')).join(' ')
  const D = 6, H = 3.1
  // enquadramento automático a partir dos vértices projetados
  const pts = boxes.flatMap((b) => [0, b.w].flatMap((dx) => [0, H].flatMap((dy) => [0, D].map((dz) => iso(b.x + dx, b.y + dy, dz)))))
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const pad = 14
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2]
  return (
    <svg viewBox={vb.join(' ')} className="max-h-[78%] w-[82%]" aria-hidden>
      {boxes.map((b, i) => {
        const top = [iso(b.x, b.y + H, 0), iso(b.x + b.w, b.y + H, 0), iso(b.x + b.w, b.y + H, D), iso(b.x, b.y + H, D)]
        const front = [iso(b.x, b.y, D), iso(b.x + b.w, b.y, D), iso(b.x + b.w, b.y + H, D), iso(b.x, b.y + H, D)]
        const side = [iso(b.x + b.w, b.y, 0), iso(b.x + b.w, b.y, D), iso(b.x + b.w, b.y + H, D), iso(b.x + b.w, b.y + H, 0)]
        const glass = b.k === 'living' || b.k === 'suite' || b.k === 'studio'
        return (
          <g key={i} stroke="#0E0E0E" strokeWidth="0.6" strokeLinejoin="round">
            <polygon points={poly(side)} fill={b.k === 'deck' ? 'none' : '#D9D3C8'} />
            <polygon points={poly(front)} fill={b.k === 'deck' ? 'none' : glass ? '#B8C7CE' : '#C9A27A'} fillOpacity={glass ? 0.8 : 1} />
            <polygon points={poly(top)} fill="#1A1A1A" />
            {b.k === 'core' && <polygon points={poly([iso(b.x + b.w * 0.6, b.y + 0.25, D), iso(b.x + b.w * 0.85, b.y + 0.25, D), iso(b.x + b.w * 0.85, b.y + 2.3, D), iso(b.x + b.w * 0.6, b.y + 2.3, D)])} fill="#B71C1C" stroke="none" />}
          </g>
        )
      })}
    </svg>
  )
}
