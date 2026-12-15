import { useEffect, useMemo, useState } from 'react'
import Stage from './Stage'
import House from './House'
import { FINISHES } from '../data/content'
import { PRESETS, layoutMassing } from '../lib/configurator'

/** Coreografia do hero: as tipologias do Bougainville se montam em sequência, módulo a módulo. */
export default function HeroScene({ still = false }: { still?: boolean }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (still) return
    const id = setInterval(() => setStep((s) => s + 1), 8000)
    return () => clearInterval(id)
  }, [still])

  const config = useMemo(() => {
    const preset = PRESETS[step % PRESETS.length]
    return { ...preset.config, finish: FINISHES[step % FINISHES.length].id }
  }, [step])
  const massing = useMemo(() => layoutMassing(config), [config])

  return (
    <Stage radius={massing.radius} height={massing.height} autoRotate={!still} interactive tone="paper">
      <House key={step} config={config} tone="paper" still={still} stagger={0.18} keyPrefix={`${step}-`} />
    </Stage>
  )
}
