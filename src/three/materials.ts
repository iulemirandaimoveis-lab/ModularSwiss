import * as THREE from 'three'
import type { Finish } from '../data/content'
import { tiled } from './textures'

/** Materiais compartilhados (criados uma vez) e materiais por acabamento/medida (cacheados). */

export const GLASS = new THREE.MeshPhysicalMaterial({
  color: '#b9cdd4',
  roughness: 0.03,
  metalness: 0.05,
  transparent: true,
  opacity: 0.26,
  envMapIntensity: 2.2,
  depthWrite: false,
})
export const RAILING = new THREE.MeshPhysicalMaterial({
  color: '#cfe0e4',
  roughness: 0.02,
  transparent: true,
  opacity: 0.18,
  envMapIntensity: 2,
  depthWrite: false,
})
export const INTERIOR_WALL = new THREE.MeshStandardMaterial({ color: '#efe2cd', emissive: '#ffcf96', emissiveIntensity: 0.55, roughness: 0.9 })
export const LED = new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffd59a', emissiveIntensity: 3.2 })
export const LINEN = new THREE.MeshStandardMaterial({ color: '#f3efe8', roughness: 0.95 })
export const FABRIC = new THREE.MeshStandardMaterial({ color: '#cfc6b8', roughness: 1 })
export const DARK_WOOD = new THREE.MeshStandardMaterial({ color: '#3b2a1e', roughness: 0.6 })
export const METAL_DARK = new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.4, metalness: 0.6 })
export const SOLAR = new THREE.MeshStandardMaterial({ color: '#1c2a44', roughness: 0.18, metalness: 0.75, envMapIntensity: 1.6 })
export const FOLIAGE = new THREE.MeshStandardMaterial({ color: '#4f6e35', roughness: 0.9, flatShading: true })
export const FOLIAGE_DARK = new THREE.MeshStandardMaterial({ color: '#3a5428', roughness: 0.9, flatShading: true })
export const BLOOM = new THREE.MeshStandardMaterial({ color: '#b5407a', roughness: 0.9, flatShading: true })
/** copas com sombreamento suave e variação de tom (vegetação orgânica) */
export const LEAVES = ['#4a6a32', '#57773a', '#3f5d2b', '#62803f', '#44622e'].map(
  (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }),
)
export const LEAVES_BLOOM = ['#b5407a', '#c4528a', '#9e3468'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }))
export const PALM_LEAF = new THREE.MeshStandardMaterial({ color: '#5b7a36', roughness: 0.8, side: THREE.DoubleSide })
export const LAMP = new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffc77a', emissiveIntensity: 4 })
export const CONCRETE = new THREE.MeshStandardMaterial({ color: '#bdb8ae', roughness: 0.9 })
export const TRUNK = new THREE.MeshStandardMaterial({ color: '#6b5440', roughness: 1 })
export const POT = new THREE.MeshStandardMaterial({ color: '#2c2d2e', roughness: 0.7 })

const cache = new Map<string, THREE.Material>()
const memo = <T extends THREE.Material>(key: string, make: () => T): T => {
  let m = cache.get(key) as T | undefined
  if (!m) {
    m = make()
    cache.set(key, m)
  }
  return m
}

const r2 = (n: number) => Math.round(n * 100) / 100

export const finishMats = (f: Finish) => ({
  fascia: memo(`fascia:${f.id}`, () => new THREE.MeshStandardMaterial({ color: f.fascia, roughness: 0.55, metalness: 0.25 })),
  frame: memo(`frame:${f.id}`, () => new THREE.MeshStandardMaterial({ color: f.frame, roughness: 0.35, metalness: 0.6 })),
  /** revestimento principal numa face de w × h metros */
  cladding: (w: number, h: number) =>
    memo(`clad:${f.id}:${r2(w)}:${r2(h)}`, () =>
      new THREE.MeshStandardMaterial({ color: f.cladding, roughness: f.claddingKind === 'wood' ? 0.75 : 0.6, map: tiled(f.claddingKind, w, h) }),
    ),
  /** ripado vertical (brise) — frestas vazadas */
  slats: (w: number, h: number) =>
    memo(`slats:${f.id}:${r2(w)}:${r2(h)}`, () =>
      new THREE.MeshStandardMaterial({ color: f.wood, roughness: 0.7, map: tiled('slats', w, h), alphaTest: 0.5, side: THREE.DoubleSide }),
    ),
  /** forros e decks em réguas de madeira */
  planks: (w: number, h: number) =>
    memo(`planks:${f.id}:${r2(w)}:${r2(h)}`, () =>
      new THREE.MeshStandardMaterial({ color: f.wood, roughness: 0.7, map: tiled('planks', w, h) }),
    ),
})

export const siteMat = (kind: 'grass' | 'paving' | 'water' | 'stone', w: number, h: number, color = '#ffffff') =>
  memo(`site:${kind}:${r2(w)}:${r2(h)}:${color}`, () =>
    kind === 'water'
      ? new THREE.MeshPhysicalMaterial({ map: tiled('water', w, h), roughness: 0.05, transmission: 0, clearcoat: 1, envMapIntensity: 1.4 })
      : new THREE.MeshStandardMaterial({ color, roughness: kind === 'grass' ? 1 : 0.85, map: tiled(kind, w, h) }),
  )

export const flat = (color: string, roughness = 0.8, metalness = 0) =>
  memo(`flat:${color}:${roughness}:${metalness}`, () => new THREE.MeshStandardMaterial({ color, roughness, metalness }))
