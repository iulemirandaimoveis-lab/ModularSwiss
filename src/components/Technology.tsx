import { TECHNOLOGY, COMPARISON, WALL_LAYERS } from '../data/content'
import { Reveal, SectionLabel, SplitTitle } from './Primitives'
import { Check } from 'lucide-react'

export default function Technology() {
  return (
    <section id="tecnologia" className="bg-paper-2 py-28">
      <div className="container-x grid grid-cols-1 gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <SectionLabel n="05">Engenharia</SectionLabel>
            <h2 className="display mt-8 text-[clamp(44px,5.5vw,88px)]">
              <SplitTitle lines={['Tecnologia', <span key="b" className="text-stone">que não aparece.</span>, 'Desempenho que se sente.']} />
            </h2>
            <p className="mt-8 max-w-md text-ink/65">
              Cada módulo é um produto de engenharia: estrutura, envelope e instalações projetados juntos,
              fabricados com tolerâncias milimétricas e inspecionados antes de sair da fábrica.
            </p>
            <Reveal className="mt-10 grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-6 rounded-[28px] border border-ink/10 bg-white p-4 md:p-5">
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
                <span className="eyebrow text-stone">Parede steel frame · de fora para dentro</span>
                <ol className="mt-3 space-y-1.5">
                  {WALL_LAYERS.map((l, i) => (
                    <li key={l} className="flex items-center gap-3 text-sm">
                      <span className="font-mono text-[10px] text-accent">0{i + 1}</span>
                      <span className={l.startsWith('Steel') ? 'font-semibold' : 'text-ink/70'}>{l}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {TECHNOLOGY.map((t, i) => (
              <Reveal as="li" key={t.title} delay={i * 0.05} className="group grid grid-cols-12 gap-4 py-8">
                  <span className="col-span-2 font-mono text-xs text-accent">0{i + 1}</span>
                  <div className="col-span-10 md:col-span-7">
                    <h3 className="text-2xl font-semibold tracking-tight">{t.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{t.text}</p>
                  </div>
                  <span className="col-span-10 col-start-3 self-start justify-self-start rounded-full border border-ink/15 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider md:col-span-3 md:justify-self-end">
                    {t.metric}
                  </span>
              </Reveal>
            ))}
          </ul>

          <Reveal className="mt-16 overflow-hidden rounded-[24px] border border-ink/10 bg-white md:rounded-[28px]">
            <div className="overflow-x-auto" data-lenis-prevent tabIndex={0} role="region" aria-label="Comparativo modular × convencional (role para ver mais)">
            <table className="w-full min-w-[480px] text-left text-[13px] md:text-sm">
              <caption className="sr-only">Comparativo entre construção modular e convencional</caption>
              <thead>
                <tr className="border-b border-ink/10">
                  <th className="p-3.5 md:p-5 font-normal"><span className="eyebrow text-stone">Critério</span></th>
                  <th className="bg-ink p-3.5 md:p-5 font-semibold text-paper">Modular Swiss</th>
                  <th className="p-3.5 md:p-5 font-normal text-ink/70">Convencional</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((r) => (
                  <tr key={r.label} className="border-b border-ink/10 last:border-0">
                    <td className="p-3.5 md:p-5 text-ink/70">{r.label}</td>
                    <td className="bg-ink/[0.03] p-3.5 md:p-5 font-medium">
                      <span className="flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" />{r.modular}</span>
                    </td>
                    <td className="p-3.5 md:p-5 text-ink/70">{r.conventional}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
