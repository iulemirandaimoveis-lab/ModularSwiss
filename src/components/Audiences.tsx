import { ArrowUpRight } from 'lucide-react'
import { AUDIENCE_PAGES } from '../lib/sections'

/** saída discreta para quem não está comprando a própria casa */
export default function Audiences() {
  return (
    <nav aria-label="Outros públicos" className="bg-paper pt-16 md:pt-20">
      <ul className="container-x grid gap-4 md:grid-cols-2">
        {AUDIENCE_PAGES.map((p) => (
          <li key={p.href}>
            <a href={p.href} className="group flex h-full items-start justify-between gap-6 rounded-[24px] border border-ink/15 p-6 transition-colors hover:border-ink/50 md:p-7">
              <span>
                <span className="block text-2xl font-semibold tracking-tight">{p.label}</span>
                <span className="mt-2 block max-w-md text-[15px] text-ink/70">{p.text}</span>
              </span>
              <ArrowUpRight size={20} className="mt-1 shrink-0 text-accent transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
