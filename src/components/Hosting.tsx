import { motion } from 'motion/react'
import { ArrowUpRight, MonitorSmartphone } from 'lucide-react'
import { HOST } from '../data/content'
import { EASE } from '../lib/motion'
import { Reveal, SectionLabel, SplitTitle } from './Primitives'

/** Barras do preview do portal — puramente ilustrativas (sem dados) */
const PREVIEW = [38, 30, 28, 33, 35, 58, 82, 61, 40, 37, 41, 64]

export default function Hosting() {
  return (
    <section id="gestao" className="overflow-hidden bg-paper-2 py-28">
      <div className="container-x">
        <SectionLabel n="07">{HOST.name} · Gestão de renda</SectionLabel>
        <div className="mt-8 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="display text-[clamp(44px,5.5vw,88px)]">
              <SplitTitle lines={['Sua casa trabalha.', <span key="b" className="text-accent">Você acompanha.</span>]} />
            </h2>
            <p className="mt-8 max-w-lg text-graphite">
              Para quem investe com foco em rentabilidade: a Modular Swiss assume a gestão completa da unidade em
              hospedagem por temporada, com padrão hoteleiro e tecnologia própria. O proprietário acompanha cada reserva,
              cada diária e cada real do repasse em tempo real.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <a href="#contato" className="btn-primary">Solicitar estudo de rentabilidade <ArrowUpRight size={16} /></a>
              <a href="/portal/" className="btn-ghost"><MonitorSmartphone size={16} />Ver o portal (demonstração)</a>
            </div>
          </div>

          <Reveal className="lg:col-span-6" delay={0.1}>
            <a href="/portal/" className="group block rounded-[28px] bg-ink p-5 text-paper shadow-2xl shadow-ink/20 md:p-7" aria-label="Abrir demonstração do portal do proprietário">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-accent-light">Portal do proprietário</span>
                <span className="eyebrow !text-[9px] text-white/40">Ilustrativo</span>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3">
                {['Ocupação', 'Diária média', 'Repasse'].map((l) => (
                  <div key={l} className="rounded-xl border border-white/10 p-3">
                    <p className="eyebrow !text-[9px] text-white/45">{l}</p>
                    <div className="mt-3 h-4 w-3/4 rounded bg-white/15" />
                  </div>
                ))}
              </div>
              <div className="mt-5 flex h-32 items-end gap-1.5 rounded-xl border border-white/10 p-3" aria-hidden>
                {PREVIEW.map((v, i) => (
                  <motion.span
                    key={i}
                    className="flex-1 rounded-t-[3px] bg-accent-light"
                    initial={{ height: 0 }}
                    whileInView={{ height: `${v}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: EASE, delay: 0.2 + i * 0.04 }}
                  />
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Airbnb', 'Booking.com', 'Expedia', 'Vrbo', 'Direta'].map((c) => (
                  <span key={c} className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-white/70">{c}</span>
                ))}
              </div>
              <p className="mt-6 inline-flex items-center gap-2 text-sm text-white/80 transition-colors group-hover:text-white">
                Explorar a demonstração <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </p>
            </a>
          </Reveal>
        </div>

        <div className="mt-20 grid gap-px overflow-hidden rounded-[24px] border border-ink/10 bg-ink/10 md:grid-cols-2 xl:grid-cols-4">
          {HOST.pillars.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06} className="bg-paper-2 p-7">
              <span className="eyebrow text-accent">0{i + 1}</span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-graphite">{p.text}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mt-20 border-y border-ink/10 py-6" aria-label="Canais de distribuição">
        <div className="flex w-max marquee gap-12 whitespace-nowrap">
          {[...HOST.channels, ...HOST.channels].map((c, i) => (
            <span key={i} className="flex items-center gap-12 text-2xl font-semibold tracking-tight text-ink/70 md:text-3xl" aria-hidden={i >= HOST.channels.length}>
              {c}<i className="h-1.5 w-1.5 bg-accent" />
            </span>
          ))}
        </div>
      </div>

      <div className="container-x mt-20 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-3xl font-semibold tracking-tight">Do estudo ao primeiro repasse.</h3>
          <p className="mt-4 text-sm leading-relaxed text-graphite">{HOST.modelNote}</p>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 lg:col-span-8">
          {HOST.steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.06}>
              <div className="border-t border-ink/15 pt-5">
                <span className="eyebrow text-accent">{s.n}</span>
                <h4 className="mt-3 text-lg font-semibold">{s.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-graphite">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <p className="container-x mt-16 text-[11px] leading-relaxed text-stone">
        Rentabilidade não garantida: depende de demanda, sazonalidade e condições de mercado. A hospedagem por temporada está
        sujeita à convenção condominial e à legislação aplicável. Marcas citadas pertencem aos respectivos titulares e
        indicam canais de distribuição utilizados, sem implicar parceria ou endosso.
      </p>
    </section>
  )
}
