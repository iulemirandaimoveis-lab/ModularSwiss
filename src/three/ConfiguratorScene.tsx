import { useMemo } from 'react'
import Stage from './Stage'
import ModuleMesh from './ModuleMesh'
import { FINISHES } from '../data/content'
import { layoutModules, useConfig } from '../lib/configurator'

export default function ConfiguratorScene({ still = false }: { still?: boolean }) {
  const config = useConfig()
  const placed = useMemo(() => layoutModules(config), [config])
  const finish = FINISHES.find((f) => f.id === config.finish)!
  const extent = Math.max(6, ...placed.map((m) => Math.abs(m.x) + m.width / 2)) * 2

  return (
    <Stage extent={extent} interactive tone="ink" atmosphere={config.atmosphere}>
      {placed.map((m) => (
        <ModuleMesh key={m.key} kind={m.kind} width={m.width} x={m.x} level={m.y} finish={finish} still={still} />
      ))}
    </Stage>
  )
}
