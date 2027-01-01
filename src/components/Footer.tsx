import { Logo } from './Primitives'
import { SITE } from '../lib/site'
import { AUDIENCE_PAGES, SECTIONS, sectionHref } from '../lib/sections'

export default function Footer() {
  return (
    <footer data-nav-tone="dark" className="bg-ink text-paper">
      <div className="container-x py-20">
        <div className="display select-none whitespace-nowrap bg-gradient-to-b from-white/[0.09] to-white/[0.015] bg-clip-text text-[clamp(44px,14.6vw,232px)] leading-[0.86] text-transparent" aria-hidden data-decorative>
          Modular Swiss
        </div>
        <div className="mt-16 grid grid-cols-1 gap-10 border-t border-white/10 pt-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo dark tagline />
            <p className="mt-4 max-w-sm text-sm text-white/50">
              Precisão suíça. Engenharia brasileira. Casas de aço e madeira, feitas na fábrica e montadas no seu terreno.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-3 text-sm text-white/60 md:col-span-4" aria-label="Rodapé">
            {[...SECTIONS.map((x) => [sectionHref(x.href), x.label]), ...AUDIENCE_PAGES.map((x) => [x.href, x.label]), ['/portal/', 'App do proprietário (demonstração)'], ['/obra/', 'Minha obra · área do cliente (demonstração)']].map(([h, l]) => (
              <a key={h} href={h} className="flex min-h-11 items-center hover:text-white">{l}</a>
            ))}
          </nav>
          <div className="text-sm text-white/60 md:col-span-3">
            <span className="font-medium text-white/80">Contato</span>
            <a href={`mailto:${SITE.email}`} className="mt-3 block hover:text-white">{SITE.email}</a>
          </div>
        </div>
        <div className="mt-16 flex flex-wrap justify-between gap-4 text-xs text-white/60">
          <span>© {new Date().getFullYear()} Modular Swiss</span>
          <span>Valores e prazos apresentados são ilustrativos.</span>
        </div>
      </div>
    </footer>
  )
}
