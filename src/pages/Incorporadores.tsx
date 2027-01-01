import Shell from './Shell'
import Investors from '../components/Investors'
import Contact from '../components/Contact'
import { interestStore } from '../lib/interest'

export default function Incorporadores() {
  return (
    <Shell>
      <Investors />
      <section aria-labelledby="loteador-titulo" className="bg-paper-2 py-16 md:py-20">
        <div className="container-x flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="loteador-titulo" className="text-3xl font-semibold tracking-tight md:text-5xl">Tem um loteamento?</h2>
            <p className="mt-4 max-w-xl text-ink/70">
              Loteadores e proprietários de glebas: avaliamos a área e estruturamos a operação de construção das residências,
              com as Linhas Chalés e Quadrados ajustadas ao mapa do loteamento.
            </p>
          </div>
          <a
            href="#contato"
            onClick={() => interestStore.set({ development: 'parceria', developmentName: 'Parceria com loteador', label: 'Parceria · novo loteamento' })}
            className="btn-primary shrink-0 justify-center"
          >
            Propor uma parceria
          </a>
        </div>
      </section>
      <Contact initialProfile="Incorporação" />
    </Shell>
  )
}
