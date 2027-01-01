import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { FAQ } from '../data/content'
import { SectionLabel, SplitTitle } from './Primitives'

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="bg-paper py-20 md:py-24">
      <div className="container-x grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionLabel>Perguntas frequentes</SectionLabel>
          <h2 className="display mt-8 text-[clamp(40px,4.5vw,72px)]">
            <SplitTitle lines={['Respostas', <span key="b" className="text-stone">diretas.</span>]} />
          </h2>
        </div>
        <ul className="border-t border-ink/15 lg:col-span-8">
          {FAQ.map((f, i) => {
            const isOpen = open === i
            return (
              <li key={f.q} className="border-b border-ink/15">
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-6 py-5 text-left"
                >
                  <span className="text-xl font-medium tracking-tight md:text-2xl">{f.q}</span>
                  <motion.span animate={{ rotate: isOpen ? 45 : 0 }} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-colors ${isOpen ? 'border-accent bg-accent text-white' : 'border-ink/20'}`}>
                    <Plus size={18} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pb-8 text-[15px] leading-relaxed text-ink/65">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
