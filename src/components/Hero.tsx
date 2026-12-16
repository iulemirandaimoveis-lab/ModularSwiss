import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { EASE } from '../lib/motion'
import { SwissCross } from './Primitives'
import { FOCUS_DEVELOPMENT } from '../data/developments'
import { chaletStore } from '../lib/chalet'
import { configModeStore } from '../lib/configMode'

const LINES = ['Arquitetura modular.', 'Precisão suíça.']

/** abre no Configurador exatamente o chalé da foto: Chalé Ampliado (2 lotes) no Bougainville */
function openHeroChalet() {
  configModeStore.set('linhas')
  chaletStore.setDevelopment('bougainville')
  chaletStore.setLine('chale')
  chaletStore.setLots(2)
  chaletStore.ui({ step: 'modelo' })
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const imgScale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1.04, 1.16])
  const imgY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '6%'])

  return (
    <section id="top" ref={ref} className="relative min-h-[100svh] overflow-hidden bg-paper swiss-grid">
      <div className="container-x relative flex min-h-[100svh] flex-col pb-8 pt-28 md:pt-32">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 1 }} className="mb-6 flex items-center gap-3 md:mb-8">
          <SwissCross className="h-3 w-3" />
          <span className="eyebrow text-stone">
            Construção inteligente<span className="hidden sm:inline"> · Futuro sustentável</span>
          </span>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <h1 className="display text-[clamp(44px,7.2vw,124px)] lg:col-span-8">
            {LINES.map((l, i) => (
              <span key={l} className="block overflow-hidden pb-[0.04em]">
                <motion.span
                  className={`block ${i === 1 ? 'font-light italic tracking-[-0.06em] text-ink/80' : ''}`}
                  initial={{ y: '110%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 1.2, ease: EASE, delay: 0.15 + i * 0.12 }}
                >
                  {i === 0 ? (
                    <>
                      Arquitetura <span className="text-accent">modular.</span>
                    </>
                  ) : (
                    l
                  )}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 1, ease: EASE }}
            className="lg:col-span-4 lg:pb-3"
          >
            <p className="max-w-md text-pretty text-[17px] leading-relaxed text-ink/75">
              Precisão suíça, engenharia brasileira. Residências em steel frame e CLT de alto desempenho, com prazo previsível e
              desenho atemporal: das linhas Quadrados aos Chalés.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#configurador" className="btn-primary">
                Configurar em 3D <ArrowUpRight size={16} />
              </a>
              <a href={`#${FOCUS_DEVELOPMENT.slug}`} className="btn-ghost">Conhecer o {FOCUS_DEVELOPMENT.name}</a>
            </div>
          </motion.div>
        </div>

        {/* render da Linha Chalés: imagem principal da home */}
        {/* LCP da página: entra só com recorte e deslocamento. Opacidade 0 adiaria o LCP até o fim do fade
            (o navegador ignora elementos invisíveis); a imagem é pré-carregada no index.html */}
        <motion.figure
          initial={reduce ? false : { y: 40, clipPath: 'inset(8% 4% 0% 4% round 28px)' }}
          animate={{ y: 0, clipPath: 'inset(0% 0% 0% 0% round 28px)' }}
          transition={{ delay: 0.1, duration: 1.2, ease: EASE }}
          className="relative mt-8 min-h-[300px] flex-1 overflow-hidden rounded-[28px] bg-ink md:mt-10 md:min-h-[340px] lg:max-h-[520px]"
        >
          <motion.img
            src="/images/chales/hero-chale-2-lotes.webp"
            srcSet="/images/chales/hero-chale-2-lotes-1000.webp 1009w, /images/chales/hero-chale-2-lotes.webp 2018w"
            sizes="(min-width: 1440px) 1340px, 100vw"
            width={2018}
            height={644}
            alt="Chalé Modular Swiss de 2 lotes ao entardecer: volume central em A com fachada de vidro até a cumeeira, chaminé em pedra, varandas laterais e piscina com deck"
            fetchPriority="high"
            decoding="async"
            style={{ scale: imgScale, y: imgY }}
            className="absolute inset-0 h-full w-full object-cover object-[50%_62%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/0 to-ink/10" />
          <figcaption className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-4 text-paper md:p-6">
            <span>
              <span className="eyebrow block !text-[10px] text-white/80">Linha Chalés · Bougainville · Garanhuns</span>
              <span className="mt-1 block text-lg font-semibold tracking-tight md:text-2xl">Chalé Ampliado · 2 lotes · 138 m²</span>
            </span>
            <a
              href="#configurador"
              onClick={openHeroChalet}
              className="inline-flex items-center gap-2 rounded-full bg-paper/95 px-4 py-2.5 text-sm font-medium text-ink backdrop-blur transition-colors hover:bg-white"
            >
              Personalizar este chalé <ArrowUpRight size={15} />
            </a>
          </figcaption>
        </motion.figure>

        <div className="mt-5 hidden items-center justify-between text-stone md:flex">
          <span className="eyebrow">Render ilustrativo · Linha Chalés</span>
          <ArrowDown size={16} className="animate-bounce" aria-hidden />
        </div>
      </div>
    </section>
  )
}
