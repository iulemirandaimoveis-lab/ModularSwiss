import { STATS } from '../data/content'

/** os quatro números do sistema, em faixa compacta logo abaixo do hero */
export default function Stats() {
  return (
    <section id="sistema" data-nav-tone="dark" aria-label="Indicadores do sistema" className="bg-ink text-paper">
      <div className="container-x py-8 md:py-10">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end border-l border-white/20 pl-4">
              <dt className="mt-1.5 text-sm leading-snug text-white/65">{s.label}</dt>
              <dd className="text-3xl font-semibold tracking-[-0.04em] md:text-4xl">{s.value}{s.suffix}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-xs text-white/60">Indicadores de referência do sistema modular; variam conforme projeto, terreno e logística.</p>
      </div>
    </section>
  )
}
