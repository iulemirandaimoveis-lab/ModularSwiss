import { useMemo } from 'react'
import { FINISHES } from '../data/content'
import { layoutMassing, type ConfigState } from '../lib/configurator'
import ModuleMesh from './ModuleMesh'
import Site from './Site'

/** Casa completa (módulos + implantação) a partir de uma configuração. */
export default function House({
  config, tone, still, stagger = 0.12, keyPrefix = '',
}: {
  config: ConfigState
  tone: 'ink' | 'paper'
  still: boolean
  /** intervalo (s) entre o pouso de cada módulo */
  stagger?: number
  keyPrefix?: string
}) {
  const massing = useMemo(() => layoutMassing(config), [config])
  const finish = FINISHES.find((f) => f.id === config.finish)!
  // térreo primeiro, depois o pavimento superior (ordem real de içamento)
  const order = useMemo(
    () => [...massing.modules].sort((a, b) => a.level - b.level || b.z - a.z || a.x - b.x),
    [massing],
  )
  return (
    <>
      <Site massing={massing} finish={finish} tone={tone} />
      {order.map((m, i) => (
        <ModuleMesh key={keyPrefix + m.key} m={m} finish={finish} solar={config.solar} delay={0.2 + i * stagger} still={still} />
      ))}
    </>
  )
}

