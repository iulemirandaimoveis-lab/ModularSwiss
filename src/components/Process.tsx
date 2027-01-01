import { Check } from 'lucide-react'
import { COMPARISON, PROCESS, TECHNOLOGY, WALL_LAYERS } from '../data/content'
import { LEAD_TIME } from '../data/pricing'
import { Reveal, SectionLabel, SplitTitle } from './Primitives'

/**
 * Como é feita: o prazo (5 etapas), a comparação com a obra convencional e a engenharia, numa seção só.
 * Sem rolagem presa: diante do cliente, um toque para cima sempre anda a página.
 */
export default function Process() {
  return (
    <section id="processo" className="bg-paper-2 py-20 md:py-24">
      <div className="container-x">
        <SectionLabel>Como é feita</SectionLabel>
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <h2 className="display text-[clamp(40px,5.4vw,84px)] lg:col-span-8">
            <SplitTitle lines={['Do projeto às chaves', `em ${LEAD_TIME.min} a ${LEAD_TIME.max} semanas.`]} />
          </h2>
          <p className="max-w-sm text-ink/70 lg:col-span-4">
            Fundação e fabricação acontecem em paralelo. É assim que o prazo encolhe sem que a qualidade dependa do clima ou da
            improvisação do canteiro.
          </p>
        </div>

        <ProcessSteps className="mt-10" />

        <div id="tecnologia" className="mt-14 grid scroll-mt-24 grid-cols-1 gap-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <ComparisonTable />
          </Reveal>
          <Reveal delay={0.08} className="grid grid-cols-[auto_minmax(0,1fr)] gap-6 rounded-[24px] border border-ink/10 bg-white p-4 md:p-5 lg:col-span-5">
            <img
              src="/images/empreendimentos/bougainville/steel-frame.webp"
              alt="Estrutura em steel frame galvanizado montada no lote"
              width={165}
              height={119}
              loading="lazy"
              decoding="async"
              className="h-full w-28 rounded-2xl object-cover md:w-36"
            />
            <div>
              <h3 className="text-base font-semibold tracking-tight">Parede da Linha Quadrados, de fora para dentro</h3>
              <ol className="mt-3 space-y-1.5">
                {WALL_LAYERS.map((l, i) => (
                  <li key={l} className="flex items-center gap-3 text-sm">
                    <span className="w-4 text-right text-xs tabular-nums text-accent">{i + 1}</span>
                    <span className={l.startsWith('Estrutura') ? 'font-semibold' : 'text-ink/70'}>{l}</span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>

        <ul className="mt-8 grid gap-x-8 border-t border-ink/15 sm:grid-cols-2 lg:grid-cols-3">
          {TECHNOLOGY.map((t) => (
            <li key={t.title} className="border-b border-ink/10 py-1">
              <details className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block text-lg font-semibold tracking-tight">{t.title}</span>
                    <span className="block text-xs text-accent">{t.tag}</span>
                  </span>
                  <span className="text-2xl font-light text-ink/60 transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="pb-4 text-[15px] leading-relaxed text-ink/70">{t.text}</p>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** as cinco etapas da obra; reutilizadas no modo Apresentar */
export function ProcessSteps({ className = '', dark = false }: { className?: string; dark?: boolean }) {
  return (
    <ol className={`grid gap-px overflow-hidden rounded-[24px] border md:grid-cols-5 ${dark ? 'border-white/10 bg-white/10' : 'border-ink/10 bg-ink/10'} ${className}`}>
      {PROCESS.map((p) => (
        <li key={p.n} className={`flex flex-col p-5 ${dark ? 'bg-ink-2' : 'bg-white'}`}>
          <span className={`text-xs ${dark ? 'text-accent-light' : 'text-accent'}`}>{p.time}</span>
          <h3 className="mt-2 text-xl font-semibold tracking-tight">{p.title}</h3>
          <p className={`mt-2 text-sm leading-relaxed ${dark ? 'text-white/70' : 'text-ink/70'}`}>{p.text}</p>
        </li>
      ))}
    </ol>
  )
}

export function ComparisonTable() {
  return (
    <div className="overflow-hidden rounded-[24px] border border-ink/10 bg-white text-ink">
      <div className="overflow-x-auto" data-lenis-prevent tabIndex={0} role="region" aria-label="Comparativo modular × convencional (role para ver mais)">
        <table className="w-full min-w-[480px] text-left text-[13px] md:text-sm">
          <caption className="sr-only">Comparativo entre construção modular e convencional</caption>
          <thead>
            <tr className="border-b border-ink/10">
              <th className="p-3.5 font-normal text-stone md:px-5">Critério</th>
              <th className="bg-ink p-3.5 font-semibold text-paper md:px-5">Modular Swiss</th>
              <th className="p-3.5 font-normal text-ink/70 md:px-5">Convencional</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((r) => (
              <tr key={r.label} className="border-b border-ink/10 last:border-0">
                <td className="p-3.5 text-ink/70 md:px-5">{r.label}</td>
                <td className="bg-ink/[0.03] p-3.5 font-medium md:px-5">
                  <span className="flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" />{r.modular}</span>
                </td>
                <td className="p-3.5 text-ink/70 md:px-5">{r.conventional}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
