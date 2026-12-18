import { motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { EASE } from '../lib/motion'

export function Reveal({
  children, delay = 0, y = 28, className, as = 'div',
}: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'li' }) {
  const Tag = as === 'li' ? motion.li : motion.div
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </Tag>
  )
}

/** Título que sobe linha a linha, com máscara — tipografia cinética */
export function SplitTitle({ lines, className, delay = 0 }: { lines: ReactNode[]; className?: string; delay?: number }) {
  // observa o título inteiro, não cada linha: a linha deslocada fica recortada pelo overflow e o
  // IntersectionObserver não a enxerga, o que deixava linhas invisíveis no celular
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const reduce = useReducedMotion()
  return (
    <span ref={ref} className={className}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em]">
          <motion.span
            className="block"
            initial={reduce ? false : { y: '105%' }}
            animate={inView || reduce ? { y: '0%' } : undefined}
            transition={{ duration: 1.1, ease: EASE, delay: delay + i * 0.09 }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  )
}

export function Counter({ to, suffix = '', className }: { to: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-15% 0px' })
  const mv = useMotionValue(0)
  const spring = useSpring(mv, { stiffness: 60, damping: 20 })
  const text = useTransform(spring, (v) => `${Math.round(v)}${suffix}`)
  useEffect(() => {
    if (inView) mv.set(to)
  }, [inView, mv, to])
  return <motion.span ref={ref} className={className}>{text}</motion.span>
}

/**
 * Marcador de seção: a cruz da marca e o nome da seção, como na navegação.
 * Sem número (as seções não são uma sequência) e sem fio decorativo.
 */
export function SectionLabel({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p className={`flex items-center gap-2.5 text-[15px] font-medium tracking-[-0.01em] ${dark ? 'text-white/75' : 'text-ink/70'}`}>
      <SwissCross className="h-3.5 w-3.5" />
      {children}
    </p>
  )
}

/** Cruz suíça — assinatura da marca, sempre em vermelho */
export function SwissCross({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-hidden>
      <rect width="32" height="32" rx="3" fill="#B71C1C" />
      <path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="#fff" />
    </svg>
  )
}

/**
 * Símbolo Modular Swiss (vetorização de referência a partir do manual de marca).
 * Substituir pelo arquivo vetorial oficial quando disponível.
 */
export function LogoMark({ className = 'h-8 w-8', dark = false }: { className?: string; dark?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden fill="none">
      {/* lâmina verde: verde-floresta no claro, variante AA no escuro (senão desaparece) */}
      <path
        d="M8.6 44.5V22.8L14.6 16.9V30.6L10.4 44.5Z"
        className={`transition-[fill] duration-500 ${dark ? 'fill-accent-light' : 'fill-accent'}`}
      />
      <g stroke="currentColor" strokeWidth="2.4" strokeLinejoin="miter" strokeLinecap="square">
        <path d="M5 45V20.6L14.8 10.8L22.6 18" />
        <path d="M24.2 45V21.6L43 3.6V45Z" />
        <path d="M30.6 45V15.6M36.8 45V9.8M24.2 31.4H30.6M36.8 27.2H43M30.6 37.6L36.8 33.2" strokeWidth="1.6" />
      </g>
    </svg>
  )
}

export function Logo({ className = '', tagline = false, dark = false }: { className?: string; tagline?: boolean; dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-3 ${dark ? 'text-paper' : ''} ${className}`}>
      <LogoMark className="h-9 w-9" dark={dark} />
      <span className="h-8 w-px bg-current opacity-20" />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-semibold tracking-[0.18em]">MODULAR</span>
        <span className={`mt-1 flex items-center gap-1.5 text-[9px] font-medium tracking-[0.42em] transition-colors duration-500 ${dark ? 'text-accent-light' : 'text-accent'}`}>
          <i className="h-px w-2.5 bg-current opacity-60" />SWISS<SwissCross className="h-2 w-2" />
        </span>
        {tagline && <span className="mt-2 text-[8px] tracking-[0.2em] opacity-60">CONSTRUÇÃO INTELIGENTE. FUTURO SUSTENTÁVEL.</span>}
      </span>
    </span>
  )
}
