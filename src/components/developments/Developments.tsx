import { useEffect, useState } from 'react'
import { DEVELOPMENTS, FOCUS_DEVELOPMENT, getDevelopment } from '../../data/developments'
import { readParam } from '../../lib/urlState'
import { SectionLabel } from '../Primitives'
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
    <section id="empreendimentos" data-nav-tone="dark" className="bg-ink py-20 text-paper md:py-24 swiss-grid-dark">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-[240px] flex-1">
            <SectionLabel dark>
              Onde construir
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

        <div className="mt-8">
          <DevelopmentShowcase key={dev.slug} dev={dev} />
        </div>
      </div>
    </section>
  )
}
