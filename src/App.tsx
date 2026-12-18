import { Suspense, lazy, useEffect, useState } from 'react'
import SmoothScroll from './components/SmoothScroll'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Stats from './components/Stats'
import Bougainville from './components/Bougainville'
import Process from './components/Process'
import Configurator from './components/Configurator'
import Collection from './components/Collection'
import Technology from './components/Technology'
import Investors from './components/Investors'
import Faq from './components/Faq'
import Contact from './components/Contact'
import Footer from './components/Footer'

// Portal do cliente em chunk próprio: não pesa no site institucional
const Portal = lazy(() => import('./portal/Portal'))

const isPortal = () => window.location.hash.startsWith('#/cliente')

export default function App() {
  const [portal, setPortal] = useState(isPortal)

  useEffect(() => {
    const on = () => {
      const p = isPortal()
      setPortal((was) => {
        if (was && !p) {
          document.title = 'Modular Swiss — Construção inteligente. Futuro sustentável.'
          requestAnimationFrame(() => document.querySelector(window.location.hash || '#top')?.scrollIntoView())
        }
        return p
      })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  if (portal) {
    return (
      <Suspense fallback={<div className="min-h-[100svh] bg-void" />}>
        <Portal />
      </Suspense>
    )
  }

  return (
    <SmoothScroll>
      <a href="#configurador" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Ir para o configurador
      </a>
      <Nav />
      <main>
        <Hero />
        <Stats />
        <Bougainville />
        <Process />
        <Configurator />
        <Collection />
        <Technology />
        <Investors />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </SmoothScroll>
  )
}
