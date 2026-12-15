import { createContext, useContext } from 'react'
import type * as THREE from 'three'

/**
 * Materiais que reagem à ambiência. Um conjunto por Canvas (e não por módulo):
 * menos programas de shader e transição de luz única para todo o conjunto.
 */
export interface StageMaterials {
  glass: THREE.MeshPhysicalMaterial
  interior: THREE.MeshStandardMaterial
}

export const MaterialsContext = createContext<StageMaterials | null>(null)

export function useStageMaterials() {
  const m = useContext(MaterialsContext)
  if (!m) throw new Error('useStageMaterials precisa estar dentro de <Stage>')
  return m
}
