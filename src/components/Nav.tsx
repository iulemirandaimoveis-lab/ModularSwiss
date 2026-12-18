import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { useState } from 'react'
import { ArrowUpRight, Menu, UserRound, X } from 'lucide-react'
import { Logo } from './Primitives'

const LINKS = [
  { href: '#bougainville', label: 'Bougainville' },
  { href: '#processo', label: 'Processo' },
  { href: '#configurador', label: 'Configurador' },
  { href: '#colecao', label: 'Coleção' },
  { href: '#investidores', label: 'Incorporadores' },
  { href: '#faq', label: 'FAQ' },
]

export default function Nav() {
  const { scrollY, scrollYProgress } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 24)
    setHidden(y > 400 && y > prev && !open)
  })

  return (
    <>
      <motion.header
        animate={{ y: hidden ? -90 : 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          scrolled ? 'bg-paper/80 backdrop-blur-xl' : 'bg-transparent'
        }`}
      >
        <div className="container-x flex h-[72px] items-center justify-between">
          <a href="#top" aria-label="Modular Swiss — início"><Logo /></a>
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Principal">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="group relative text-[13px] text-ink/70 transition-colors hover:text-ink">
                {l.label}
                <span className="absolute -bottom-1 left-0 h-px w-0 bg-accent transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <a href="#/cliente" className="hidden items-center gap-2 rounded-full border border-ink/15 px-4 py-2.5 text-[13px] text-ink/80 transition hover:border-ink hover:text-ink md:inline-flex">
              <UserRound size={15} /> Minha obra
            </a>
            <a href="#contato" className="btn-primary hidden !py-2.5 !px-5 sm:inline-flex">
              Estudo técnico <ArrowUpRight size={16} />
            </a>
            <button
              onClick={() => setOpen((o) => !o)}
              className="grid h-10 w-10 place-items-center rounded-full border border-ink/15 lg:hidden"
              aria-label={open ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={open}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        <motion.div style={{ scaleX: scrollYProgress }} className="h-px origin-left bg-accent" />
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-40 bg-ink pt-24 text-paper lg:hidden"
          >
            <nav className="container-x flex flex-col">
              {LINKS.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                  className="flex items-baseline justify-between border-b border-white/10 py-5 text-4xl font-semibold tracking-tight"
                >
                  {l.label}
                  <span className="eyebrow text-accent-light">0{i + 1}</span>
                </motion.a>
              ))}
              <a href="#/cliente" onClick={() => setOpen(false)} className="mt-10 flex items-center gap-2 self-start text-lg text-white/80">
                <UserRound size={18} /> Minha obra · área do cliente
              </a>
              <a href="#contato" onClick={() => setOpen(false)} className="btn-primary mt-6 self-start">
                Solicitar estudo técnico <ArrowUpRight size={16} />
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
