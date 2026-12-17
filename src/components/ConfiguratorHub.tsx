import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Layers3, MapPinned } from 'lucide-react'
import ChaletAtelier from './ChaletAtelier'
import Configurator from './Configurator'
import { SectionLabel, SplitTitle } from './Primitives'
import { PLANNED_DEVELOPMENTS } from '../data/developments'
import { configModeStore, useConfigMode, type ConfigMode } from '../lib/configMode'
import { RESERVATIONS_ENABLED } from '../lib/reservations'
import { EASE } from '../lib/motion'

const MODES: { id: ConfigMode; icon: typeof Layers3; title: string; short: string; detail: string }[] = [
  {
    id: 'linhas',
    icon: Layers3,
    title: 'Linhas Quadrados e Chalés',
    short: 'Projetos prontos para personalizar',
    detail: 'Projetos prontos para personalizar em 3D: silhueta, materiais, tecnologia e identidade.',
  },
  {
    id: 'lote',
    icon: MapPinned,
    title: 'Sob medida no seu lote',
    short: 'Escolha o lote na planta real',
    detail: `Escolha o lote na planta real (${PLANNED_DEVELOPMENTS.map((d) => d.name).join(' ou ')}) e componha módulo a módulo${RESERVATIONS_ENABLED ? ', com pré-reserva' : ''}.`,
  },
]

/**
 * Configurador único do site. Duas portas de entrada para o mesmo objetivo (estudo técnico com orçamento):
 * partir de um projeto das linhas Modular Swiss ou de um lote real da planta. Uma seção, um link no menu.
 */
export default function ConfiguratorHub() {
  const mode = useConfigMode()

  // links antigos (#chales) continuam abrindo as linhas
  useEffect(() => {
    if (window.location.hash === '#chales') configModeStore.set('linhas')
  }, [])

  return (
    <section id="configurador" data-nav-tone="dark" className="relative overflow-hidden bg-ink text-paper swiss-grid-dark">
      <span id="chales" className="absolute top-0" aria-hidden />
      <div className="container-x pt-24 md:pt-28">
        <SectionLabel dark>Configurador</SectionLabel>
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <h2 className="display text-[clamp(40px,6.5vw,104px)] lg:col-span-7">
            <SplitTitle lines={['Sua casa,', <span key="b" className="text-white/55">peça por peça.</span>]} />
          </h2>
          <p className="max-w-md text-white/60 lg:col-span-5">
            Comece por um projeto das linhas Modular Swiss ou pelo seu lote na planta real do empreendimento. Os dois caminhos
            terminam no mesmo estudo técnico, com área, prazo e faixa de investimento ao vivo.
          </p>
        </div>

        <div role="tablist" aria-label="Como você quer começar" className="mt-8 grid grid-cols-2 gap-2 md:mt-10 md:gap-3">
          {MODES.map((m) => {
            const on = mode === m.id
            const Icon = m.icon
            return (
              <button
                key={m.id}
                role="tab"
                id={`modo-${m.id}`}
                aria-selected={on}
                aria-controls="configurador-painel"
                onClick={() => configModeStore.set(m.id)}
                className={`relative flex items-start gap-3 overflow-hidden rounded-2xl border p-3 text-left transition-colors md:gap-4 md:p-5 ${
                  on ? 'border-transparent text-ink' : 'border-white/15 text-paper hover:border-white/40'
                }`}
              >
                {on && <motion.span layoutId="config-mode" className="absolute inset-0 bg-paper" transition={{ type: 'spring', bounce: 0.15, duration: 0.55 }} />}
                <span className={`relative hidden h-10 w-10 shrink-0 place-items-center rounded-full sm:grid ${on ? 'bg-ink text-paper' : 'bg-white/10'}`}>
                  <Icon size={18} aria-hidden />
                </span>
                <span className="relative">
                  <span className="block text-sm font-semibold leading-tight tracking-tight md:text-lg">{m.title}</span>
                  <span className={`mt-1 block text-xs leading-snug sm:text-sm ${on ? 'text-ink/70' : 'text-white/60'}`}>
                    <span className="sm:hidden">{m.short}</span>
                    <span className="hidden sm:inline">{m.detail}</span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* troca imediata: o painel anterior (e o seu contexto WebGL) sai no mesmo quadro em que o novo entra,
          sem esperar animação de saída — a resposta ao toque fica abaixo de 400 ms (Doherty) */}
      <motion.div
        key={mode}
        id="configurador-painel"
        role="tabpanel"
        aria-labelledby={`modo-${mode}`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
      >
        {mode === 'linhas' ? <ChaletAtelier /> : <Configurator />}
      </motion.div>
    </section>
  )
}
