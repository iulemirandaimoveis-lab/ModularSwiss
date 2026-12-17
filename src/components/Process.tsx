import { LEAD_TIME } from '../data/pricing'
import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { PROCESS } from '../data/content'
import { Reveal, SectionLabel, SplitTitle } from './Primitives'

export default function Process() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 1], ['0%', '-58%'])
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  return (
    <section id="processo" ref={ref} className="relative bg-paper lg:h-[320vh]">
      <div className="lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-center lg:overflow-hidden">
        <div className="container-x pt-24 lg:pt-0">
          <SectionLabel>Processo</SectionLabel>
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <h2 className="display text-[clamp(44px,6.5vw,104px)] lg:col-span-8">
              <SplitTitle lines={['Do projeto às chaves', `em ${LEAD_TIME.min} a ${LEAD_TIME.max}`, 'semanas.']} />
            </h2>
            <p className="max-w-sm text-ink/65 lg:col-span-4">
              Fundação e fabricação acontecem em paralelo. É assim que o prazo encolhe sem que a qualidade
              dependa do clima ou da improvisação do canteiro.
            </p>
          </div>
          <div className="mt-10 hidden h-px w-full bg-ink/10 lg:block">
            <motion.div style={{ width: bar }} className="h-px bg-accent" />
          </div>
        </div>

        {/* desktop: trilho horizontal guiado pelo scroll */}
        <motion.ol style={{ x }} className="mt-14 hidden gap-6 pl-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))] lg:flex">
          {PROCESS.map((p) => (
            <li key={p.n} className="shrink-0"><Step {...p} /></li>
          ))}
        </motion.ol>

        {/* mobile/tablet */}
        <ol className="container-x mt-12 grid grid-cols-1 gap-4 pb-24 lg:hidden">
          {PROCESS.map((p, i) => (
            <Reveal as="li" key={p.n} delay={i * 0.05}>
              <Step {...p} />
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Step({ n, title, time, text }: (typeof PROCESS)[number]) {
  return (
    <div className="group relative flex min-h-[330px] w-full shrink-0 flex-col justify-between overflow-hidden rounded-[28px] border border-ink/10 bg-white/60 p-8 transition-colors duration-500 hover:bg-ink hover:text-paper lg:w-[30vw] lg:max-w-[440px]">
      <div className="flex items-start justify-between">
        <span className="display text-[96px] text-ink/55 transition-colors duration-500 group-hover:text-accent">{n}</span>
        <span className="eyebrow rounded-full border border-current/20 px-3 py-1.5 opacity-70">{time}</span>
      </div>
      <div>
        <h3 className="text-3xl font-semibold tracking-tight">{title}</h3>
        <p className="mt-3 text-[15px] leading-relaxed opacity-65">{text}</p>
      </div>
    </div>
  )
}
