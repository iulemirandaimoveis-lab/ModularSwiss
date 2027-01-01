import { Suspense, lazy, useEffect } from 'react'
import { useReducedMotion } from 'motion/react'
import Shell from './pages/Shell'
import Hero from './components/Hero'
import Stats from './components/Stats'
import Collection from './components/Collection'
import Developments from './components/developments/Developments'
import ConfiguratorHub from './components/ConfiguratorHub'
import Process from './components/Process'
import Audiences from './components/Audiences'
import Faq from './components/Faq'
import Contact from './components/Contact'
import { presentation, usePresentation } from './lib/presentation'

const Presentation = lazy(() => import('./presentation/Presentation'))

/** Com o roteiro aberto a home sai da árvore: um só contexto 3D ativo por vez (o iOS limita os contextos). */
export default function App() {
  const { chapter, session } = usePresentation()
  if (chapter) {
    return (
      <Suspense fallback={<div className="fixed inset-0 grid place-items-center bg-ink text-white/70" role="status">Abrindo a apresentação…</div>}>
        <Presentation key={session} chapter={chapter} />
      </Suspense>
    )
  }
  return <Home />
}

function Home() {
  const reduce = useReducedMotion()
  // volta da apresentação exatamente para o ponto de onde saiu
  useEffect(() => {
    const y = presentation.takeScroll()
    if (!y) return
    const t = window.setTimeout(() => window.scrollTo({ top: y, behavior: 'instant' }), reduce ? 0 : 60)
    return () => window.clearTimeout(t)
  }, [reduce])

  return (
    <Shell>
      <Hero />
      <Stats />
      <Collection />
      <Developments />
      <ConfiguratorHub />
      <Process />
      <Audiences />
      <Faq />
      <Contact />
    </Shell>
  )
}
