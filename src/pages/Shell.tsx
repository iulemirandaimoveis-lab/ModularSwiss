import type { ReactNode } from 'react'
import SmoothScroll from '../components/SmoothScroll'
import Nav from '../components/Nav'
import Footer from '../components/Footer'

/** moldura comum da home e das páginas por público */
export default function Shell({ children }: { children: ReactNode }) {
  return (
    <SmoothScroll>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Ir para o conteúdo
      </a>
      <Nav />
      <main id="conteudo" tabIndex={-1} className="outline-none">{children}</main>
      <Footer />
    </SmoothScroll>
  )
}
