import { useMemo } from 'react'
import Stage from './Stage'
import House from './House'
import { layoutMassing, useConfig } from '../lib/configurator'

export default function ConfiguratorScene({ still = false }: { still?: boolean }) {
  const config = useConfig()
  const massing = useMemo(() => layoutMassing(config), [config])
  return (
    <Stage radius={massing.radius} height={massing.height} interactive tone="ink">
      <House config={config} tone="ink" still={still} stagger={0.05} />
    </Stage>
  )
}
