import { STATS } from '../data/content'
import { Counter, Reveal, SwissCross } from './Primitives'

const WORDS = ['Precisão', 'Prazo', 'Previsibilidade', 'Desempenho', 'Rastreabilidade', 'Desenho']

export default function Stats() {
  return (
    <section id="sistema" data-nav-tone="dark" className="bg-ink text-paper">
      <div className="overflow-hidden border-b border-white/10 py-6">
        <div className="marquee flex w-max gap-16 whitespace-nowrap">
          {[...WORDS, ...WORDS, ...WORDS, ...WORDS].map((w, i) => (
            <span key={i} className="flex items-center gap-16 text-5xl font-light tracking-tight text-white/80 md:text-7xl">
              {w} <SwissCross className="h-3 w-3" />
            </span>
          ))}
        </div>
      </div>
      <div className="container-x grid grid-cols-1 gap-px py-20 md:grid-cols-2 lg:grid-cols-4">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.08} className="border-t border-white/15 pr-8 pt-6">
            <Counter to={s.value} suffix={s.suffix} className="display block text-6xl md:text-7xl" />
            <p className="mt-5 max-w-[16rem] text-sm leading-relaxed text-white/55">{s.label}</p>
          </Reveal>
        ))}
      </div>
      <p className="container-x pb-10 font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
        Indicadores de referência do sistema modular; variam conforme projeto, terreno e logística.
      </p>
    </section>
  )
}
