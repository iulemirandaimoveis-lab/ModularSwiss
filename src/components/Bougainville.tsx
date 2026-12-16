import { AnimatePresence, motion } from 'motion/react'
import { useState, type KeyboardEvent } from 'react'
import { ArrowUpRight, Bath, BedDouble, Car, Check, MapPin, Maximize, Ruler, SlidersHorizontal } from 'lucide-react'
import { chaletStore } from '../lib/chalet'
import { BOUGAINVILLE, TYPOLOGIES, type Shot } from '../data/content'
import { EASE } from '../lib/motion'
import { Reveal, SectionLabel, SplitTitle, SwissCross } from './Primitives'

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

export default function Bougainville() {
  const [active, setActive] = useState(0)
  const t = TYPOLOGIES[active]

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (active + (e.key === 'ArrowRight' ? 1 : TYPOLOGIES.length - 1)) % TYPOLOGIES.length
    setActive(next)
    document.getElementById(`tip-tab-${TYPOLOGIES[next].id}`)?.focus()
  }

  return (
    <section id="bougainville" className="bg-ink py-28 text-paper swiss-grid-dark">
      <div className="container-x">
        <SectionLabel n="01" dark accent="text-accent-light">Empreendimento em destaque</SectionLabel>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2 className="display text-[clamp(52px,8vw,132px)]">
              <SplitTitle lines={['Bougainville']} />
            </h2>
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="eyebrow flex items-center gap-2 text-accent-light"><MapPin size={13} /> {BOUGAINVILLE.city}</span>
              <span className="eyebrow flex items-center gap-2 text-white/50"><SwissCross className="h-2.5 w-2.5" /> {BOUGAINVILLE.nickname}</span>
            </p>
          </div>
          <div className="lg:col-span-5">
            <p className="text-2xl font-light italic leading-snug tracking-tight text-white/85 md:text-3xl">{BOUGAINVILLE.claim}</p>
            <p className="mt-5 max-w-md text-white/55">
              Três tipologias de residências em steel frame, desenhadas para o clima e a paisagem de Garanhuns,
              do lote padrão ao terreno de esquina.
            </p>
          </div>
        </div>

        {/* seletor de tipologias */}
        <div role="tablist" aria-label="Tipologias do Bougainville" onKeyDown={onKey} className="mt-16 grid gap-3 sm:grid-cols-3">
          {TYPOLOGIES.map((ty, i) => {
            const on = i === active
            return (
              <button
                key={ty.id}
                id={`tip-tab-${ty.id}`}
                role="tab"
                aria-selected={on}
                aria-controls={`tip-panel-${ty.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                className={`group relative flex items-center gap-4 overflow-hidden rounded-2xl border p-3 text-left transition-colors duration-300 ${
                  on ? 'border-accent-light bg-white/[0.06]' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <Img shot={ty.thumb} className="h-16 w-24 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0">
                  <span className={`eyebrow ${on ? 'text-accent-light' : 'text-white/40'}`}>{ty.code} · {ty.lot}</span>
                  <span className="mt-1 block truncate text-lg font-semibold tracking-tight">{ty.name}</span>
                  <span className="font-mono text-xs text-white/50">≈ {ty.builtArea} m² construídos</span>
                </span>
              </button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={t.id}
            id={`tip-panel-${t.id}`}
            role="tabpanel"
            aria-labelledby={`tip-tab-${t.id}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mt-6"
          >
            <div className="grid gap-6 lg:grid-cols-12">
              <figure className="relative overflow-hidden rounded-[28px] border border-white/10 bg-ink-2 lg:col-span-8">
                <Img shot={t.cover} eager={active === 0} className="aspect-[16/9] h-full w-full object-cover" />
                <figcaption className="eyebrow absolute bottom-4 left-4 rounded-full bg-ink/70 px-3 py-1.5 !text-[9px] text-white/70 backdrop-blur">
                  Perspectiva ilustrativa
                </figcaption>
              </figure>

              <div className="flex flex-col rounded-[28px] border border-white/10 bg-white/[0.03] p-7 lg:col-span-4">
                <span className="eyebrow text-accent-light">Tipologia {t.code}</span>
                <h3 className="mt-2 text-4xl font-semibold tracking-[-0.04em]">{t.name}</h3>
                <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 text-sm">
                  <Spec icon={<Maximize size={15} />} label="Terreno" value={`≈ ${t.lotArea} m²`} sub={t.lot} />
                  <Spec icon={<Ruler size={15} />} label="Área construída" value={`≈ ${t.builtArea} m²`} />
                  <Spec icon={<BedDouble size={15} />} label="Dormitórios" value={t.bedrooms} />
                  <Spec icon={<Bath size={15} />} label="Banheiros" value={String(t.baths)} />
                  <Spec icon={<Car size={15} />} label="Vagas" value={String(t.parking)} />
                  <Spec icon={<MapPin size={15} />} label="Endereço" value={BOUGAINVILLE.street} />
                </dl>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {t.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/75">
                      <Check size={12} className="text-accent-light" /> {h}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap gap-2 lg:mt-auto">
                  <a href="#contato" className="btn-primary !bg-paper !text-ink hover:!bg-accent-light">
                    Consultar disponibilidade <ArrowUpRight size={16} />
                  </a>
                  <a
                    href="#chales"
                    onClick={() => {
                      chaletStore.setDevelopment('bougainville')
                      chaletStore.setLine('quadrado')
                      chaletStore.setLots(t.id === 'padrao' ? 1 : t.id === 'dupla' ? 2 : 4)
                      chaletStore.ui({ step: 'modelo', exploded: false })
                    }}
                    className="btn-ghost text-white/85"
                  >
                    <SlidersHorizontal size={15} /> Personalizar no Atelier
                  </a>
                </div>
              </div>
            </div>

            {/* ambientes */}
            <div className="mt-6">
              <span className="eyebrow text-white/40">Ambientes</span>
              <ul className="mt-3 flex gap-3 overflow-x-auto pb-2" data-lenis-prevent>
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

        {/* implantação */}
        <div className="mt-20 grid gap-6 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <figure className="overflow-hidden rounded-[28px] border border-white/10">
              <Img shot={BOUGAINVILLE.block} className="h-full w-full object-cover" />
            </figure>
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col gap-6 lg:col-span-5">
            <div>
              <span className="eyebrow text-accent-light">Implantação</span>
              <h3 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
                Uma quadra pensada como conjunto.
              </h3>
              <p className="mt-4 text-white/60">
                Lotes padrão, duplos e de esquina na Rua Projetada 03, com recuos ajardinados, coberturas
                preparadas para energia solar e paisagismo que valoriza o clima local.
              </p>
            </div>
            <ul className="grid gap-2 text-sm text-white/75">
              {BOUGAINVILLE.optionals.map((o) => (
                <li key={o} className="flex items-center gap-3 border-t border-white/10 pt-2">
                  <span className="h-1.5 w-1.5 bg-accent-light" /> {o}
                </li>
              ))}
            </ul>
            <figure className="mt-auto overflow-hidden rounded-2xl border border-white/10">
              <Img shot={BOUGAINVILLE.implantation} className="w-full" />
            </figure>
          </Reveal>
        </div>

        <p className="mt-8 font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-white/35">
          Imagens meramente ilustrativas. Mobiliário, paisagismo e veículos são sugestões de decoração. Áreas aproximadas,
          sujeitas ao projeto aprovado e à disponibilidade de lotes.
        </p>
      </div>
    </section>
  )
}

function Spec({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="bg-ink p-4">
      <dt className="eyebrow flex items-center gap-2 !text-[9px] text-white/45">{icon} {label}</dt>
      <dd className="mt-2 font-semibold">{value}</dd>
      {sub && <dd className="text-xs text-white/45">{sub}</dd>}
    </div>
  )
}
