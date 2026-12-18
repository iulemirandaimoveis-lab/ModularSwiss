import { motion } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import ChaletAtelier from './ChaletAtelier'
import TerrainPicker from './TerrainPicker'
import { SectionLabel, SplitTitle } from './Primitives'
import { chaletEstimate, chaletStore, useChalet } from '../lib/chalet'
import { EASE } from '../lib/motion'

/**
 * Configurador único do site: uma jornada, do terreno ao estudo enviado.
 * 01 · Onde construir — Bougainvillea, Alto Bellevue (planta real de lotes) ou terreno próprio (divisas da matrícula).
 * 02 · Projeto — a coleção completa (Chalés e Quadrados) em qualquer terreno, com o encaixe calculado nas medidas reais,
 *      e a personalização no 3D até o resumo com PDF e WhatsApp.
 *
 * Leis de UX: Hick/Miller (duas etapas, cada uma com poucas decisões por vez), goal-gradient (etapas numeradas com
 * status ao vivo), Tesler (o lote-padrão evita bloquear quem ainda não escolheu o lote), Jakob (fluxo de
 * configurador automotivo: escolher, ver, ajustar, enviar), Doherty (troca de terreno e projeto sem recarregar a cena).
 */
export default function ConfiguratorHub() {
  const s = useChalet()
  const e = chaletEstimate(s)

  // links antigos (#chales, #palco-3d, #lot-…) caem no configurador único
  useEffect(() => {
    if (/^#(chales|palco-3d|lot-)/.test(window.location.hash)) {
      requestAnimationFrame(() => document.getElementById('etapa-projeto')?.scrollIntoView({ block: 'start' }))
    }
  }, [])

  const toProject = () => {
    chaletStore.ui({ step: 'modelo', exploded: false })
    document.getElementById('etapa-projeto')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const terrainStatus = s.site
    ? `${e.lot.label}, ${e.lot.area.toLocaleString('pt-BR')} m²`
    : s.terrain === 'proprio'
      ? 'Informe as medidas do terreno'
      : `${e.terrain.name}, lote-padrão ${e.lot.size.replace(' m', '')} m`

  return (
    <section id="configurador" data-nav-tone="dark" className="relative overflow-hidden bg-ink text-paper swiss-grid-dark">
      <span id="chales" className="absolute top-0" aria-hidden />
      <div className="container-x pt-24 md:pt-28">
        <SectionLabel dark>Configurador</SectionLabel>
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <h2 className="display text-[clamp(40px,6.5vw,104px)] lg:col-span-7">
            <SplitTitle lines={['Sua casa,', <span key="b" className="text-white/55">no seu terreno.</span>]} />
          </h2>
          <p className="max-w-md text-white/60 lg:col-span-5">
            Escolha onde construir, veja quais projetos da coleção cabem nas medidas reais e personalize no 3D. O estudo sai
            com área, prazo e faixa de investimento, pronto para enviar.
          </p>
        </div>

        <section id="etapa-terreno" aria-labelledby="etapa-terreno-titulo" className="mt-12 scroll-mt-24 md:mt-16">
          <Stage n={1} id="etapa-terreno-titulo" title="Onde você vai construir?" status={terrainStatus} done={!!s.site} />
          <TerrainPicker onChosen={toProject} />
        </section>
      </div>

      <section id="etapa-projeto" aria-labelledby="etapa-projeto-titulo" className="mt-14 scroll-mt-20 md:mt-20">
        <div className="container-x">
          <Stage
            n={2}
            id="etapa-projeto-titulo"
            title="Escolha e personalize o projeto"
            status={`${e.model.name}, ${e.lot.fit.label.toLowerCase()}`}
            done={false}
          />
        </div>
        <ChaletAtelier />
      </section>
    </section>
  )
}

function Stage({ n, id, title, status, done }: { n: number; id: string; title: string; status: ReactNode; done: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-8">
      <div className="flex items-baseline gap-4">
        <span className="font-mono text-sm tabular-nums text-accent-light" aria-hidden>
          {String(n).padStart(2, '0')}
        </span>
        <h3 id={id} className="text-2xl font-semibold tracking-[-0.03em] md:text-4xl">
          <span className="sr-only">Etapa {n}: </span>
          {title}
        </h3>
      </div>
      <motion.p
        key={String(status)}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
        aria-live="polite"
        className={`flex min-h-9 w-fit max-w-full items-center gap-2 rounded-full border px-3.5 text-xs md:text-sm ${
          done ? 'border-accent-light/40 text-white/85' : 'border-white/15 text-white/65'
        }`}
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${done ? 'bg-accent-light' : 'bg-white/40'}`} aria-hidden />
        <span className="truncate">{status}</span>
      </motion.p>
    </div>
  )
}
