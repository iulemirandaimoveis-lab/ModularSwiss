import { useEffect, useState } from 'react'
import { MapPin, Plus } from 'lucide-react'
import {
  DEVELOPMENT_STATUS_LABEL, DEVELOPMENTS, FOCUS_DEVELOPMENT, getDevelopment,
} from '../../data/developments'
import { interestStore } from '../../lib/interest'
import { readParam } from '../../lib/urlState'
import { ALL_MODELS, DEVELOPMENTS as LINE_DEVELOPMENTS } from '../../data/chalets'
import { Reveal, SectionLabel } from '../Primitives'
import DevelopmentShowcase from './DevelopmentShowcase'

/** Slug do empreendimento a partir do hash: #bougainville ou #bougainville-lotes */
const slugFromHash = () => {
  const h = window.location.hash.slice(1)
  return DEVELOPMENTS.find((d) => h === d.slug || h.startsWith(`${d.slug}-`))?.slug
}

/** Empreendimento indicado pela URL: hash (#slug) ou link compartilhado (?empreendimento=slug) */
const slugFromUrl = () => slugFromHash() ?? getDevelopment(readParam('empreendimento'))?.slug

export default function Developments() {
  const [slug, setSlug] = useState(() => slugFromUrl() ?? FOCUS_DEVELOPMENT.slug)
  const dev = getDevelopment(slug) ?? FOCUS_DEVELOPMENT
  const multi = DEVELOPMENTS.length > 1

  useEffect(() => {
    const onHash = () => {
      const s = slugFromHash()
      if (s) setSlug(s)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <section id="empreendimentos" data-nav-tone="dark" className="bg-ink py-28 text-paper swiss-grid-dark">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-[240px] flex-1">
            <SectionLabel dark>
              {dev.focus ? 'Empreendimento em foco' : 'Empreendimentos'}
            </SectionLabel>
          </div>
          {multi && (
            <div role="tablist" aria-label="Empreendimentos" className="flex flex-wrap gap-2">
              {DEVELOPMENTS.map((d) => (
                <button
                  key={d.slug}
                  role="tab"
                  aria-selected={d.slug === dev.slug}
                  onClick={() => setSlug(d.slug)}
                  className={`min-h-11 rounded-full border px-4 py-2 text-sm transition-colors ${
                    d.slug === dev.slug ? 'border-paper bg-paper text-ink' : 'border-white/15 text-white/70 hover:border-white/40'
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-10">
          <DevelopmentShowcase key={dev.slug} dev={dev} />
        </div>

        {/* portfólio da operação */}
        <div className="mt-28 border-t border-white/15 pt-10">
          <Reveal className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <span className="eyebrow text-accent-light">Operação Modular Swiss</span>
              <h3 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">Loteamentos atendidos</h3>
            </div>
            <p className="text-white/55 lg:col-span-5">
              Levamos as Linhas Chalés e Quadrados para loteamentos selecionados, ajustadas ao mapa de cada um.
              Novas praças entram no portfólio conforme a aprovação dos projetos.
            </p>
          </Reveal>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEVELOPMENTS.map((d) => {
              return (
                <li key={d.slug}>
                  <a
                    href={`#${d.slug}`}
                    onClick={() => setSlug(d.slug)}
                    className={`group flex h-full flex-col overflow-hidden rounded-[24px] border transition-colors ${
                      d.slug === dev.slug ? 'border-accent-light' : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="relative aspect-[16/9] overflow-hidden">
                      <img
                        src={d.media.hero.src}
                        alt={d.media.hero.alt}
                        width={d.media.hero.w}
                        height={d.media.hero.h}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <span className="eyebrow absolute left-3 top-3 rounded-full bg-ink/75 px-3 py-1.5 !text-xs text-accent-light backdrop-blur">
                        {DEVELOPMENT_STATUS_LABEL[d.status]}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <span className="flex items-center gap-2 text-sm text-white/60"><MapPin size={13} /> {d.city}, {d.state}</span>
                      <span className="mt-2 text-2xl font-semibold tracking-tight">{d.name}</span>
                      <span className="mt-auto pt-4 text-sm text-white/60">
                        {lineSummary(d.slug)}{d.plan ? ' e mapa de lotes' : ''}
                      </span>
                    </div>
                  </a>
                </li>
              )
            })}
            <li>
              <a
                href="#contato"
                onClick={() => interestStore.set({ development: 'parceria', developmentName: 'Parceria com loteador', label: 'Parceria · novo loteamento' })}
                className="group flex h-full min-h-[260px] flex-col justify-between rounded-[24px] border border-dashed border-white/20 p-6 transition-colors hover:border-accent-light"
              >
                <span className="grid h-12 w-12 place-items-center rounded-full border border-white/20 transition-colors group-hover:border-accent-light group-hover:text-accent-light">
                  <Plus size={18} />
                </span>
                <span>
                  <span className="eyebrow text-white/55">Próximo loteamento</span>
                  <span className="mt-2 block text-2xl font-semibold tracking-tight">Tem um loteamento?</span>
                  <span className="mt-2 block text-sm text-white/55">
                    Loteadores e proprietários de glebas: avaliamos a área e estruturamos a operação de construção
                    das residências.
                  </span>
                </span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}

/** "6 projetos de linha": derivado do mapa (composições de lotes aceitas) e do catálogo */
function lineSummary(slug: string) {
  const d = LINE_DEVELOPMENTS.find((x) => x.id === slug)
  if (!d) return 'Projeto sob medida'
  const n = ALL_MODELS.filter((m) => d.lots.includes(m.lots)).length
  return `${n} projetos de linha`
}
