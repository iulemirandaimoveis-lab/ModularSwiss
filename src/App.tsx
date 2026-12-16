import SmoothScroll from './components/SmoothScroll'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Stats from './components/Stats'
import Bougainville from './components/Bougainville'
import ChaletAtelier from './components/ChaletAtelier'
import Process from './components/Process'
import Configurator from './components/Configurator'
import Collection from './components/Collection'
import Technology from './components/Technology'
import Investors from './components/Investors'
import Faq from './components/Faq'
import Contact from './components/Contact'
import Footer from './components/Footer'

export default function App() {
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
        <ChaletAtelier />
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
