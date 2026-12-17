import { STATS } from '../data/content'
import { Counter, Reveal } from './Primitives'

export default function Stats() {
  return (
    <section id="sistema" data-nav-tone="dark" className="bg-ink text-paper">
      <div className="container-x grid grid-cols-1 gap-px py-20 md:grid-cols-2 lg:grid-cols-4">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.08} className="border-t border-white/15 pr-8 pt-6">
            <Counter to={s.value} suffix={s.suffix} className="display block text-6xl md:text-7xl" />
            <p className="mt-5 max-w-[16rem] text-sm leading-relaxed text-white/55">{s.label}</p>
          </Reveal>
        ))}
      </div>
      <p className="container-x pb-10 text-[13px] text-white/60">
        Indicadores de referência do sistema modular; variam conforme projeto, terreno e logística.
      </p>
    </section>
  )
}
