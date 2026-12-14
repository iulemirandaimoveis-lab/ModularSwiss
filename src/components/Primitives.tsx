import { motion, useInView, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { EASE } from '../lib/motion'

export function Reveal({
  children, delay = 0, y = 28, className,
}: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  )
}

/** Título que sobe linha a linha, com máscara — tipografia cinética */
export function SplitTitle({ lines, className, delay = 0 }: { lines: ReactNode[]; className?: string; delay?: number }) {
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em]">
          <motion.span
            className="block"
            initial={{ y: '105%' }}
            whileInView={{ y: '0%' }}
            viewport={{ once: true }}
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

export function SectionLabel({ n, children, dark = false, accent = 'text-swiss' }: { n: string; children: ReactNode; dark?: boolean; accent?: string }) {
  return (
    <div className={`flex items-center gap-4 border-t pt-4 ${dark ? 'border-white/15 text-white/60' : 'border-ink/15 text-stone'}`}>
      <span className={`eyebrow ${accent}`}>{n}</span>
      <span className="eyebrow">{children}</span>
    </div>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
        <rect x="1" y="1" width="10" height="10" fill="currentColor" />
        <rect x="13" y="1" width="10" height="10" fill="currentColor" />
        <rect x="1" y="13" width="10" height="10" fill="currentColor" />
        <rect x="13" y="13" width="10" height="10" fill="#E1251B" />
      </svg>
      <span className="text-[17px] font-semibold tracking-[-0.03em]">
        Modular<span className="font-normal">Swiss</span>
      </span>
    </span>
  )
}
