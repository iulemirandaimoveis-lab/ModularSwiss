import SmoothScroll from './components/SmoothScroll'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Stats from './components/Stats'
import Developments from './components/developments/Developments'
import Process from './components/Process'
import ConfiguratorHub from './components/ConfiguratorHub'
import Collection from './components/Collection'
import Technology from './components/Technology'
import Investors from './components/Investors'
import Hosting from './components/Hosting'
import Faq from './components/Faq'
import Contact from './components/Contact'
import Footer from './components/Footer'

export default function App() {
  return (
    <SmoothScroll>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Ir para o conteúdo
      </a>
      <Nav />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <Hero />
        <Stats />
        <Developments />
        <Collection />
        <ConfiguratorHub />
        <Process />
        <Technology />
        <Investors />
        <Hosting />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </SmoothScroll>
  )
}
