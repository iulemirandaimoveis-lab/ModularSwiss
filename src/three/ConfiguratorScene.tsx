import { useEffect, useMemo, useRef } from 'react'
import type * as THREE from 'three'
import Stage from './Stage'
import House from './House'
import { layoutMassing, useConfig } from '../lib/configurator'
import { registerExportTarget } from './exportModel'

export default function ConfiguratorScene({ still = false }: { still?: boolean }) {
  const config = useConfig()
  const massing = useMemo(() => layoutMassing(config), [config])
  const house = useRef<THREE.Group>(null)
  useEffect(() => {
    registerExportTarget(house.current)
    return () => registerExportTarget(null)
  }, [])
  return (
    <Stage radius={massing.radius} height={massing.height} interactive tone="ink">
      <group ref={house} name="ModularSwiss_Casa">
        <House config={config} tone="ink" still={still} stagger={0.05} />
      </group>
    </Stage>
  )
}
