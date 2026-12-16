import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { ArrowDown, ArrowUpRight, MousePointer2 } from 'lucide-react'
import SceneSlot from './SceneSlot'
import { EASE } from '../lib/motion'
import { SwissCross } from './Primitives'
import { FOCUS_DEVELOPMENT } from '../data/developments'

const LINES = ['Arquitetura', 'modular.', 'Precisão', 'suíça.']

export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const sceneY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '-12%'])
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  return (
    <section id="top" ref={ref} className="relative min-h-[100svh] overflow-hidden bg-paper swiss-grid">
      <motion.div style={{ y: sceneY }} className="absolute inset-x-0 bottom-0 top-[42%] lg:inset-0 lg:left-[30%]">
        <SceneSlot scene="hero" className="relative h-full w-full" />
      </motion.div>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-paper via-paper/70 to-transparent lg:via-paper/30" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-paper via-paper/85 to-transparent lg:h-40 lg:via-transparent" />

      <motion.div style={{ y: textY, opacity: fade }} className="container-x pointer-events-none relative flex min-h-[100svh] flex-col justify-between pb-10 pt-32">
        <div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 1 }}
            className="mb-10 flex items-center gap-3"
          >
            <SwissCross className="h-3 w-3" />
            <span className="eyebrow text-stone">
              Construção inteligente<span className="hidden sm:inline"> · Futuro sustentável</span>
            </span>
          </motion.div>

          <h1 className="display text-[clamp(52px,8.6vw,148px)]">
            {LINES.map((l, i) => (
              <span key={l} className="block overflow-hidden pb-[0.04em]">
                <motion.span
                  className={`block ${i === 1 ? 'text-accent' : ''} ${i >= 2 ? 'font-light italic tracking-[-0.06em]' : ''}`}
                  initial={{ y: '110%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 1.2, ease: EASE, delay: 0.15 + i * 0.1 }}
                >
                  {l}
                </motion.span>
              </span>
            ))}
          </h1>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 1, ease: EASE }}
          className="pointer-events-auto mt-12 grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end"
        >
          <p className="max-w-md text-pretty text-[17px] leading-relaxed text-ink/75 md:col-span-5">
            Precisão suíça, engenharia brasileira. Residências e empreendimentos em steel frame de alto desempenho,
            com prazo previsível e desenho atemporal.
          </p>
          <div className="flex flex-wrap gap-3 md:col-span-4">
            <a href="#configurador" className="btn-primary">
              Configurar em 3D <ArrowUpRight size={16} />
            </a>
            <a href={`#${FOCUS_DEVELOPMENT.slug}`} className="btn-ghost">Conhecer o {FOCUS_DEVELOPMENT.name}</a>
          </div>
          <div className="hidden items-center justify-end gap-6 text-stone md:col-span-3 md:flex">
            <span className="eyebrow flex items-center gap-2"><MousePointer2 size={13} /> Arraste para girar</span>
            <ArrowDown size={16} className="animate-bounce" />
          </div>
        </motion.div>
      </motion.div>
    </section>
  )
}
