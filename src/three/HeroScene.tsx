import { useEffect, useMemo, useState } from 'react'
import Stage from './Stage'
import ModuleMesh from './ModuleMesh'
import { FINISHES, MODELS } from '../data/content'
import { configStore, layoutModules, type ConfigState } from '../lib/configurator'

/** Coreografia do hero: os modelos da coleção se montam em sequência. */
export default function HeroScene({ still = false }: { still?: boolean }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (still) return
    const id = setInterval(() => setStep((s) => s + 1), 6500)
    return () => clearInterval(id)
  }, [still])

  const model = MODELS[step % MODELS.length]
  const finish = FINISHES[step % FINISHES.length]

  const placed = useMemo(() => {
    const counts: ConfigState['counts'] = { core: 0, living: 0, suite: 0, studio: 0, deck: 0 }
    model.composition.forEach((k) => counts[k]++)
    return layoutModules({ ...configStore.get(), counts, floors: model.composition.length > 5 ? 2 : 1, finish: finish.id })
  }, [model, finish])

  const extent = Math.max(...placed.map((m) => Math.abs(m.x) + m.width / 2)) * 2

  return (
    <Stage extent={extent} autoRotate={!still} interactive tone="paper" atmosphere="entardecer">
      {placed.map((m, i) => (
        <ModuleMesh
          key={`${step}-${m.key}`}
          kind={m.kind}
          width={m.width}
          x={m.x}
          level={m.y}
          finish={finish}
          delay={0.25 + i * 0.32}
          still={still}
        />
      ))}
    </Stage>
  )
}
