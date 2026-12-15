import { useMemo } from 'react'
import Stage from './Stage'
import House from './House'
import { layoutMassing, useConfig } from '../lib/configurator'

export default function ConfiguratorScene({ still = false }: { still?: boolean }) {
  const config = useConfig()
  const massing = useMemo(() => layoutMassing(config), [config])
  const px = massing.pool?.x
  const pz = massing.pool?.z
  const focus = useMemo(() => ({ garden: px === undefined || pz === undefined ? null : { x: px, z: pz } }), [px, pz])
  return (
    <Stage radius={massing.radius} height={massing.height} interactive tone="ink" controls="studio" focus={focus}>
      <House config={config} tone="ink" still={still} stagger={0.05} />
    </Stage>
  )
}
