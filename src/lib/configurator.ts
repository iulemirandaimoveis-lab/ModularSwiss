import { useSyncExternalStore } from 'react'
import {
  DECK_PRICE_PER_M2, FINISHES, MODULE_DEPTH, MODULE_TYPES, SITE_WORKS_FACTOR,
  type FinishId, type ModuleKind,
} from '../data/content'

export interface ConfigState {
  counts: Record<ModuleKind, number>
  finish: FinishId
  floors: 1 | 2
}

const DEFAULT: ConfigState = {
  counts: { core: 1, living: 1, suite: 2, studio: 0, deck: 1 },
  finish: 'alpine',
  floors: 1,
}

let state: ConfigState = DEFAULT
const listeners = new Set<() => void>()

export const configStore = {
  get: () => state,
  set(next: Partial<ConfigState> | ((s: ConfigState) => Partial<ConfigState>)) {
    const patch = typeof next === 'function' ? next(state) : next
    state = { ...state, ...patch }
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  setCount(kind: ModuleKind, delta: number) {
    const t = MODULE_TYPES.find((m) => m.kind === kind)!
    configStore.set((s) => ({
      counts: { ...s.counts, [kind]: Math.min(t.max, Math.max(t.min, s.counts[kind] + delta)) },
    }))
  },
  loadComposition(kinds: ModuleKind[], floors: 1 | 2 = 1) {
    const counts: Record<ModuleKind, number> = { core: 0, living: 0, suite: 0, studio: 0, deck: 0 }
    kinds.forEach((k) => counts[k]++)
    configStore.set({ counts, floors })
  },
}

export const useConfig = () => useSyncExternalStore(configStore.subscribe, configStore.get, configStore.get)

/** ordem visual dos módulos na implantação */
const ORDER: ModuleKind[] = ['deck', 'living', 'core', 'suite', 'studio']

export interface PlacedModule {
  key: string
  kind: ModuleKind
  x: number
  y: number
  width: number
}

/**
 * Implantação linear. Em 2 pavimentos, as suítes/studios sobem e criam
 * um balanço de 1,5 m sobre o térreo — gesto estrutural típico do sistema.
 */
export function layoutModules(s: ConfigState): PlacedModule[] {
  const list: ModuleKind[] = []
  ORDER.forEach((k) => {
    for (let i = 0; i < s.counts[k]; i++) list.push(k)
  })

  let ground: ModuleKind[] = list
  let upper: ModuleKind[] = []
  if (s.floors === 2) {
    const privateKinds = list.filter((k) => k === 'suite' || k === 'studio')
    const groundKinds = list.filter((k) => k !== 'suite' && k !== 'studio')
    if (privateKinds.length && groundKinds.length) {
      ground = groundKinds
      upper = privateKinds
    }
  }

  const widthOf = (k: ModuleKind) => MODULE_TYPES.find((m) => m.kind === k)!.width
  const place = (kinds: ModuleKind[], y: number, offset: number, tag: string) => {
    let x = offset
    return kinds.map((kind, i) => {
      const w = widthOf(kind)
      const p = { key: `${tag}-${kind}-${i}`, kind, x: x + w / 2, y, width: w }
      x += w
      return p
    })
  }

  const groundPlaced = place(ground, 0, 0, 'g')
  const groundWidth = ground.reduce((a, k) => a + widthOf(k), 0)
  const upperWidth = upper.reduce((a, k) => a + widthOf(k), 0)
  // balanço: pavimento superior desloca 1,5 m além do eixo do térreo
  const upperOffset = Math.max(0, groundWidth - upperWidth) / 2 + 1.5
  const upperPlaced = place(upper, 1, upperOffset, 'u')

  const all = [...groundPlaced, ...upperPlaced]
  const minX = Math.min(...all.map((m) => m.x - m.width / 2))
  const maxX = Math.max(...all.map((m) => m.x + m.width / 2))
  const center = (minX + maxX) / 2
  return all.map((m) => ({ ...m, x: m.x - center }))
}

/** Premissas da estimativa — fonte única para o cálculo e para o texto exibido ao usuário */
export const ESTIMATE = {
  twoFloorFactor: 1.06,
  rangeLow: 0.92,
  rangeHigh: 1.1,
  baseWeeks: 14,
  weeksPerModule: 0.6,
  twoFloorWeeks: 2,
} as const

export function estimate(s: ConfigState) {
  const finish = FINISHES.find((f) => f.id === s.finish)!
  let built = 0
  let deck = 0
  let modules = 0
  MODULE_TYPES.forEach((t) => {
    const area = t.width * MODULE_DEPTH * s.counts[t.kind]
    modules += s.counts[t.kind]
    if (t.built) built += area
    else deck += area
  })
  const base = built * finish.pricePerM2 * (s.floors === 2 ? ESTIMATE.twoFloorFactor : 1) + deck * DECK_PRICE_PER_M2
  const total = base * (1 + SITE_WORKS_FACTOR)
  const weeks = ESTIMATE.baseWeeks + Math.ceil(modules * ESTIMATE.weeksPerModule) + (s.floors === 2 ? ESTIMATE.twoFloorWeeks : 0)
  return {
    finish,
    built,
    deck,
    modules,
    low: Math.round((total * ESTIMATE.rangeLow) / 1000) * 1000,
    high: Math.round((total * ESTIMATE.rangeHigh) / 1000) * 1000,
    weeks,
  }
}

export function summary(s: ConfigState) {
  const e = estimate(s)
  const parts = MODULE_TYPES.filter((t) => s.counts[t.kind] > 0).map((t) => `${s.counts[t.kind]}× ${t.name}`)
  return `${parts.join(', ')} · acabamento ${e.finish.name} · ${s.floors} pavimento(s) · ${e.built} m² construídos${e.deck ? ` + ${e.deck} m² de deck` : ''}`
}
