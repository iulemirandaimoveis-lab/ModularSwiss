import { AnimatePresence, motion } from 'motion/react'
import { useState, type KeyboardEvent } from 'react'
import { Bath, BedDouble, Car, Check, ChevronDown, MapPin, Maximize, Ruler } from 'lucide-react'
import { DEVELOPMENT_STATUS_LABEL, type Development, type Shot } from '../../data/developments'
import { EASE } from '../../lib/motion'
import { Reveal, SplitTitle, SwissCross } from '../Primitives'
import { ALL_MODELS, DEVELOPMENTS as LINE_DEVELOPMENTS, roomsText, type ChaletModelId, type DevelopmentId } from '../../data/chalets'
import { chaletStore, lotsFor } from '../../lib/chalet'

function Img({ shot, className = '', eager = false }: { shot: Shot; className?: string; eager?: boolean }) {
  return (
    <img
      src={shot.src}
      alt={shot.alt}
      width={shot.w}
      height={shot.h}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
    />
  )
}

export default function DevelopmentShowcase({ dev }: { dev: Development }) {
  const TYPOLOGIES = dev.typologies
  const [active, setActive] = useState(0)
  // o essencial fica à vista; fotos, tipologias e implantação abrem sob demanda
  const [more, setMore] = useState(false)
  const t = TYPOLOGIES[Math.min(active, TYPOLOGIES.length - 1)] as Development['typologies'][number] | undefined

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (active + (e.key === 'ArrowRight' ? 1 : TYPOLOGIES.length - 1)) % TYPOLOGIES.length
    setActive(next)
    document.getElementById(`tip-tab-${dev.slug}-${TYPOLOGIES[next].id}`)?.focus()
  }

  return (
    <div id={dev.slug} className="scroll-mt-24">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <span className="eyebrow inline-flex items-center gap-2 rounded-full border border-accent-light/40 px-3 py-1.5 text-accent-light">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-light" /> {DEVELOPMENT_STATUS_LABEL[dev.status]}{dev.phase && `, ${dev.phase.toLowerCase()}`}
            </span>
            <h2 className="display mt-5 text-[clamp(44px,6.4vw,100px)]">
              <SplitTitle key={dev.slug} lines={[dev.name]} />
            </h2>
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="eyebrow flex items-center gap-2 text-accent-light"><MapPin size={13} /> {dev.city}, {dev.state}</span>
              {dev.nickname && <span className="eyebrow flex items-center gap-2 text-white/50"><SwissCross className="h-2.5 w-2.5" /> {dev.nickname}</span>}
            </p>
          </div>
          <div className="lg:col-span-5">
            <p className="text-2xl font-light italic leading-snug tracking-tight text-white/85 md:text-3xl">{dev.claim}</p>
            <p className="mt-5 max-w-md text-white/55">{dev.summary}</p>
          </div>
        </div>

        {dev.facts && (
          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[24px] border border-white/10 bg-white/10 md:grid-cols-3 lg:grid-cols-6">
            {dev.facts.map((f) => (
              <div key={f.label} className="bg-ink p-5">
                <dt className="eyebrow !text-xs text-white/55">{f.label}</dt>
                <dd className="mt-2 text-lg font-semibold tracking-tight">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <figure className="relative overflow-hidden rounded-[28px] border border-white/10 bg-ink-2 lg:col-span-8">
            <Img shot={dev.media.hero} className="aspect-[16/9] h-full w-full object-cover" />
            <figcaption className="eyebrow absolute bottom-4 left-4 rounded-full bg-ink/70 px-3 py-1.5 !text-xs text-white/75 backdrop-blur">
              Perspectiva ilustrativa
            </figcaption>
          </figure>
          <div className="flex flex-col rounded-[28px] border border-white/10 bg-white/[0.03] p-6 md:p-7 lg:col-span-4">
            <h3 className="eyebrow text-accent-light">{dev.amenities?.title ?? 'O que dá para construir'}</h3>
            <ul className="mt-4 grid gap-2 text-sm text-white/75 sm:grid-cols-2 lg:grid-cols-1">
              {(dev.amenities?.items ?? [...dev.typologies.map((t) => `${t.name}: ${t.builtArea} m², ${t.bedrooms}`), ...dev.optionals]).map((a) => (
                <li key={a} className="flex items-center gap-3 border-t border-white/10 pt-2">
                  <Check size={13} className="shrink-0 text-accent-light" /> {a}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* planta real do loteamento → escolha de lote no configurador */}
        {dev.plan && (
          <Reveal className="mt-6">
            <div id={`${dev.slug}-lotes`} className="grid scroll-mt-24 grid-cols-1 gap-6 rounded-[28px] border border-white/10 bg-white/[0.03] p-6 md:p-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <span className="eyebrow text-accent-light">Planta do loteamento</span>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">Escolha o lote real e veja a casa implantada nele.</h3>
                <p className="mt-4 max-w-xl text-white/65">
                  Busque sua quadra e seu lote, some lotes confrontantes e veja quais projetos da coleção cabem: o 3D
                  implanta a casa nas medidas do terreno, com testada, profundidade e área.
                </p>
              </div>
              <div className="flex flex-col gap-4 lg:col-span-5 lg:items-end">
                <a href="#etapa-terreno" onClick={() => chaletStore.setTerrain(dev.slug as DevelopmentId)} className="btn-primary !bg-paper !text-ink hover:!bg-accent-light">
                  Escolher lote na planta
                </a>
                <span className="text-xs text-white/55 lg:text-right">
                  Fonte: {dev.plan.source}.{' '}
                  {dev.plan.status === 'reconstruida' ? 'Traçado reconstruído, áreas aproximadas (±3%).' : 'Planta registrada.'}{' '}
                  Disponibilidade confirmada pelo comercial.
                </span>
              </div>
            </div>
          </Reveal>
        )}

        <button
          type="button"
          aria-expanded={more}
          aria-controls={`${dev.slug}-detalhes`}
          onClick={() => setMore((v) => !v)}
          className="btn-ghost mt-6 min-h-12 text-white/85"
        >
          {more ? 'Recolher os detalhes' : `Ver fotos, casas e implantação do ${dev.name}`}
          <ChevronDown size={16} className={`transition-transform ${more ? 'rotate-180' : ''}`} aria-hidden />
        </button>

        {more && (
          <div id={`${dev.slug}-detalhes`} className="mt-10 space-y-16">
            {dev.amenities && (
              <div>
                <h3 className="text-2xl font-semibold tracking-tight md:text-3xl">{dev.amenities.title}</h3>
                <ul className="mt-5 flex gap-3 overflow-x-auto rounded-2xl pb-2" data-lenis-prevent tabIndex={0} aria-label={`${dev.amenities.title} (role para ver mais)`}>
                  {dev.amenities.gallery.map((g) => (
                    <li key={g.src} className="shrink-0">
                      <figure>
                        <Img shot={g} className="h-[200px] w-auto rounded-2xl border border-white/10 object-cover" />
                        <figcaption className="mt-2 text-xs text-white/60">{g.alt}</figcaption>
                      </figure>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
        {t && (<>
        <h3 className="text-2xl font-semibold tracking-tight md:text-3xl">Linha Quadrados no {dev.name}</h3>
        {/* seletor de tipologias */}
        <div role="tablist" aria-label={`Tipologias do ${dev.name}`} onKeyDown={onKey} className={`mt-6 grid grid-cols-1 gap-3 ${TYPOLOGIES.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {TYPOLOGIES.map((ty, i) => {
            const on = i === active
            return (
              <button
                key={ty.id}
                id={`tip-tab-${dev.slug}-${ty.id}`}
                role="tab"
                aria-selected={on}
                aria-controls={`tip-panel-${dev.slug}-${ty.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                className={`group relative flex items-center gap-4 overflow-hidden rounded-2xl border p-3 text-left transition-colors duration-300 ${
                  on ? 'border-accent-light bg-white/[0.06]' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <Img shot={ty.thumb} className="h-16 w-24 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold tracking-tight">{ty.name}</span>
                  <span className={`block text-xs ${on ? 'text-accent-light' : 'text-white/60'}`}>{ty.lot.replace(' · ', ', ')}, {ty.builtArea} m² construídos</span>
                </span>
              </button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={dev.slug + t.id}
            id={`tip-panel-${dev.slug}-${t.id}`}
            role="tabpanel"
            aria-labelledby={`tip-tab-${dev.slug}-${t.id}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mt-6"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <figure className="relative overflow-hidden rounded-[28px] border border-white/10 bg-ink-2 lg:col-span-8">
                <Img shot={t.cover} eager={active === 0} className="aspect-[16/9] h-full w-full object-cover" />
                <figcaption className="eyebrow absolute bottom-4 left-4 rounded-full bg-ink/70 px-3 py-1.5 !text-xs text-white/70 backdrop-blur">
                  Perspectiva ilustrativa
                </figcaption>
              </figure>

              <div className="flex flex-col rounded-[28px] border border-white/10 bg-white/[0.03] p-7 lg:col-span-4">
                <h3 className="text-4xl font-semibold tracking-[-0.04em]">{t.name}</h3>
                <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 text-sm">
                  <Spec icon={<Maximize size={15} />} label="Terreno" value={`≈ ${t.lotArea} m²`} sub={t.lot} />
                  <Spec icon={<Ruler size={15} />} label="Área construída" value={`≈ ${t.builtArea} m²`} />
                  <Spec icon={<BedDouble size={15} />} label="Quartos" value={t.bedrooms} />
                  <Spec icon={<Bath size={15} />} label="Banheiros" value={String(t.baths)} />
                  <Spec icon={<Car size={15} />} label="Vagas" value={String(t.parking)} />
                  <Spec icon={<MapPin size={15} />} label="Endereço" value={dev.address} />
                </dl>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {t.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/75">
                      <Check size={12} className="text-accent-light" /> {h}
                    </li>
                  ))}
                </ul>
                <a
                  href="#configurador"
                  onClick={() => chaletStore.openModel(`q-${t.id}` as ChaletModelId, dev.slug as DevelopmentId)}
                  className="btn-primary mt-8 self-start !bg-paper !text-ink hover:!bg-accent-light lg:mt-auto"
                >
                  Personalizar esta residência
                </a>
              </div>
            </div>

            {/* ambientes */}
            <div className="mt-6">
              <span className="eyebrow text-white/55">Ambientes</span>
              <ul className="mt-3 flex gap-3 overflow-x-auto rounded-2xl pb-2" data-lenis-prevent tabIndex={0} aria-label={`Ambientes da ${t.name} (role para ver mais)`}>
                {t.gallery.map((g) => (
                  <li key={g.src} className="shrink-0">
                    <figure>
                      <Img shot={g} className="h-[148px] w-auto rounded-2xl border border-white/10 object-cover" />
                      <figcaption className="mt-2 text-xs text-white/55">{g.alt}</figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </AnimatePresence>
        </>)}

        <LineModels dev={dev} skipQuadrados={TYPOLOGIES.length > 0} />

        {/* implantação */}
        {(dev.media.block || dev.media.implantation) && (
          <div className="mt-20 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {dev.media.block && (
              <Reveal className="lg:col-span-7">
                <figure className="overflow-hidden rounded-[28px] border border-white/10">
                  <Img shot={dev.media.block} className="h-full w-full object-cover" />
                </figure>
              </Reveal>
            )}
            <Reveal delay={0.1} className="flex flex-col gap-6 lg:col-span-5">
              <div>
                {dev.typologies.length ? (
                  <>
                    <span className="eyebrow text-accent-light">Implantação</span>
                    <h3 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
                      Uma quadra pensada como conjunto.
                    </h3>
                    <p className="mt-4 text-white/60">
                      Lotes padrão, duplos e de esquina, com recuos ajardinados, coberturas preparadas para energia solar
                      e paisagismo que valoriza o clima local.
                    </p>
                  </>
                ) : (
                  <>
                    <span className="eyebrow text-accent-light">Localização</span>
                    <h3 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{dev.address}</h3>
                    <p className="mt-4 text-white/60">
                      Cada residência é projetada para o lote escolhido: o estudo de viabilidade do site já considera
                      testada, profundidade e área reais de cada um dos lotes da planta.
                    </p>
                  </>
                )}
              </div>
              <ul className="grid gap-2 text-sm text-white/75">
                {dev.optionals.map((o) => (
                  <li key={o} className="flex items-center gap-3 border-t border-white/10 pt-2">
                    <span className="h-1.5 w-1.5 bg-accent-light" /> {o}
                  </li>
                ))}
              </ul>
              {dev.media.implantation && (
                <figure className="mt-auto overflow-hidden rounded-2xl border border-white/10">
                  <Img shot={dev.media.implantation} className="w-full" />
                </figure>
              )}
            </Reveal>
          </div>
        )}
            </div>
          </div>
        )}

        <p className="mt-8 font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-white/55">
          {dev.disclaimer}
        </p>
    </div>
  )
}

function Spec({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="bg-ink p-4">
      <dt className="eyebrow flex items-center gap-2 !text-xs text-white/55">{icon} {label}</dt>
      <dd className="mt-2 font-semibold">{value}</dd>
      {sub && <dd className="text-xs text-white/55">{sub}</dd>}
    </div>
  )
}

/**
 * A coleção completa no empreendimento: cada projeto ocupa os lotes-padrão que a sua pegada pede neste mapa.
 * Quando o empreendimento já mostra os Quadrados com fotos, aqui entram só os Chalés.
 */
const lotsText = (n: number) => `${n} ${n > 1 ? 'lotes' : 'lote'}`

function LineModels({ dev, skipQuadrados }: { dev: Development; skipQuadrados: boolean }) {
  const lineDev = LINE_DEVELOPMENTS.find((d) => d.id === dev.slug)
  if (!lineDev) return null
  const models = ALL_MODELS.filter((m) => !(skipQuadrados && m.line === 'quadrado'))
  const groups = (['chale', 'quadrado'] as const)
    .map((line) => ({ line, items: models.filter((m) => m.line === line) }))
    .filter((g) => g.items.length)
  return (
    <div className="mt-16">
      <h3 className="text-2xl font-semibold tracking-tight md:text-3xl">
        {skipQuadrados ? `Linha Chalés no ${dev.name}` : `Projetos das Linhas no ${dev.name}`}
      </h3>
      <p className="mt-2 max-w-xl text-sm text-white/60">
        Lotes de {lineDev.verified ? '' : 'cerca de '}{lineDev.lot.w} × {lineDev.lot.d} m: cada projeto ocupa os lotes vizinhos de que precisa. Abra no configurador para escolher o lote, os acabamentos e ver a estimativa.
      </p>
      {groups.map((g) => (
        <div key={g.line} className="mt-6">
          {!skipQuadrados && <p className="mb-3 text-sm font-medium text-white/80">{g.line === 'chale' ? 'Linha Chalés' : 'Linha Quadrados'}</p>}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((m) => (
              <li key={m.id}>
                <a
                  href="#configurador"
                  onClick={() => chaletStore.openModel(m.id, lineDev.id)}
                  className="flex min-h-[72px] items-center justify-between gap-4 rounded-2xl border border-white/10 px-5 py-4 transition-colors hover:border-accent-light"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-semibold tracking-tight">{m.name}</span>
                    <span className="block text-xs text-white/60">{lotsText(lotsFor(m, lineDev.lot))}, {m.built} m², {roomsText(m)}</span>
                  </span>
                  <span className="shrink-0 text-sm text-accent-light">Personalizar</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
