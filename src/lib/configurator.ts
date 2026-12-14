import { useSyncExternalStore } from 'react'
import {
  DECK_PRICE_PER_M2, FINISHES, GARAGE_MAX, GARAGE_PRICE_PER_SPACE, MODULE_DEPTH as D, MODULE_TYPES,
  POOL_PRICE, SITE_WORKS_FACTOR, SOLAR_PRICE,
  type FinishId, type ModuleKind,
} from '../data/content'

export interface ConfigState {
  counts: Record<ModuleKind, number>
  finish: FinishId
  floors: 1 | 2
  /** vagas cobertas (carport) */
  garage: number
  pool: boolean
  solar: boolean
}

const EMPTY: Record<ModuleKind, number> = { core: 0, living: 0, suite: 0, studio: 0, deck: 0 }

export const DEFAULT_CONFIG: ConfigState = {
  counts: { core: 1, living: 1, suite: 2, studio: 1, deck: 1 },
  finish: 'graphite',
  floors: 2,
  garage: 2,
  pool: true,
  solar: false,
}

/** Pontos de partida inspirados nas tipologias do Bougainville (área resultante é recalculada ao vivo). */
export const PRESETS: { id: string; name: string; config: ConfigState }[] = [
  {
    id: 'padrao',
    name: 'Padrão',
    config: { ...DEFAULT_CONFIG, counts: { core: 1, living: 1, suite: 2, studio: 1, deck: 1 }, garage: 2 },
  },
  {
    id: 'dupla',
    name: 'Dupla',
    config: { ...DEFAULT_CONFIG, counts: { core: 2, living: 2, suite: 4, studio: 2, deck: 1 }, garage: 3 },
  },
  {
    id: 'esquina',
    name: 'Esquina',
    config: { ...DEFAULT_CONFIG, counts: { core: 2, living: 4, suite: 6, studio: 2, deck: 2 }, garage: 3, solar: true },
  },
]

let state: ConfigState = DEFAULT_CONFIG
const listeners = new Set<() => void>()

export const configStore = {
  get: () => state,
  set(next: Partial<ConfigState> | ((s: ConfigState) => Partial<ConfigState>)) {
    const patch = typeof next === 'function' ? next(state) : next
    state = { ...state, ...patch }
    // sobrado só faz sentido com suítes/studios para subir
    if (state.floors === 2 && state.counts.suite + state.counts.studio === 0) state = { ...state, floors: 1 }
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
  setGarage(delta: number) {
    configStore.set((s) => ({ garage: Math.min(GARAGE_MAX, Math.max(0, s.garage + delta)) }))
  },
  reset() {
    configStore.set(DEFAULT_CONFIG)
  },
  loadComposition(kinds: ModuleKind[], floors: 1 | 2 = 1) {
    const counts = { ...EMPTY }
    kinds.forEach((k) => counts[k]++)
    configStore.set({ counts, floors })
  },
}

export const useConfig = () => useSyncExternalStore(configStore.subscribe, configStore.get, configStore.get)

/* ------------------------------------------------------------------ */
/* Motor de implantação                                                */
/* ------------------------------------------------------------------ */

export interface PlacedModule {
  key: string
  kind: ModuleKind
  /** centro do módulo no plano (x = frente, z = profundidade; +z aponta para a rua) */
  x: number
  z: number
  level: 0 | 1
  width: number
  /** extremidades da barra: recebem empena revestida e moldura de canto */
  edgeL: boolean
  edgeR: boolean
  /** suíte em balanço com varanda (vidro recuado + guarda-corpo) */
  balcony: boolean
  /** cobertura exposta (recebe placas solares e platibanda) */
  top: boolean
  /** pavimento superior sem nada embaixo: recebe pilares */
  pilotis: boolean
}

export interface Rect { x: number; z: number; w: number; d: number }

export interface Massing {
  modules: PlacedModule[]
  carport: (Rect & { covered: boolean }) | null
  pool: Rect | null
  lot: Rect
  /** raio do conjunto (para enquadramento da câmera) */
  radius: number
  height: number
}

const widthOf = (k: ModuleKind) => MODULE_TYPES.find((m) => m.kind === k)!.width
const lengthOf = (ks: ModuleKind[]) => ks.reduce((a, k) => a + widthOf(k), 0)

/** Distribui os módulos em barras paralelas de comprimento equilibrado. */
function packRows(kinds: ModuleKind[], maxLen: number): ModuleKind[][] {
  if (!kinds.length) return []
  const total = lengthOf(kinds)
  const n = Math.max(1, Math.ceil(total / maxLen))
  const target = total / n
  const rows: ModuleKind[][] = [[]]
  let len = 0
  kinds.forEach((k) => {
    const w = widthOf(k)
    const row = rows[rows.length - 1]
    if (row.length && len + w > target + 1.6 && rows.length < n + 1) {
      rows.push([k])
      len = w
    } else {
      row.push(k)
      len += w
    }
  })
  return rows
}

const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0)

/**
 * Implantação no lote, calibrada pelas perspectivas do Bougainville:
 *  - térreo social (living + core) em barras de até ~13,5 m; decks prolongam a barra frontal;
 *  - carport à esquerda da barra frontal;
 *  - no sobrado, o bloco íntimo sobe, cobre o carport e avança 1,5 m em balanço sobre a fachada,
 *    com varanda e guarda-corpo de vidro nas suítes frontais;
 *  - piscina lateral, junto ao deck.
 */
export function layoutMassing(s: ConfigState): Massing {
  const list = (k: ModuleKind) => Array.from({ length: s.counts[k] }, () => k)
  const privateKinds = [...list('suite'), ...list('studio')]
  const socialKinds = [...list('living'), ...list('core')]
  const twoFloors = s.floors === 2 && privateKinds.length > 0 && socialKinds.length > 0

  const groundKinds = twoFloors ? socialKinds : [...socialKinds, ...privateKinds]
  const groundRows = packRows(groundKinds, 13.5)
  if (!groundRows.length) groundRows.push([])
  groundRows[0].push(...list('deck'))

  const cw = s.garage * 3
  const modules: PlacedModule[] = []

  const placeRows = (rows: ModuleKind[][], level: 0 | 1, startX: (r: number) => number, zShift: number) => {
    rows.forEach((row, r) => {
      let x = startX(r)
      row.forEach((kind, i) => {
        const w = widthOf(kind)
        modules.push({
          key: `${level}-${r}-${kind}-${i}`,
          kind,
          x: x + w / 2,
          z: -r * D + zShift,
          level,
          width: w,
          edgeL: i === 0,
          edgeR: i === row.length - 1,
          balcony: level === 1 && r === 0 && kind === 'suite',
          top: true,
          pilotis: false,
        })
        x += w
      })
    })
  }

  // barras do térreo, alternadas em 1,5 m para quebrar a volumetria
  placeRows(groundRows, 0, (r) => (r % 2 ? 1.5 : 0), 0)

  if (twoFloors) {
    const front = lengthOf(groundRows[0])
    const upperRows = packRows(privateKinds, Math.max(9, front + cw))
    // o bloco íntimo começa sobre o carport (ou avança 1,5 m em balanço lateral)
    placeRows(upperRows, 1, () => (cw ? -cw : -1.5), 1.5)
  }

  const carport = cw
    ? { x: -cw / 2, z: 0, w: cw, d: D, covered: false }
    : null

  // cobertura exposta / apoio do pavimento superior
  const ground = modules.filter((m) => m.level === 0)
  const upper = modules.filter((m) => m.level === 1)
  ground.forEach((g) => {
    g.top = !upper.some(
      (u) => overlap(u.x - u.width / 2, u.x + u.width / 2, g.x - g.width / 2, g.x + g.width / 2) > 0.5 &&
        overlap(u.z - D / 2, u.z + D / 2, g.z - D / 2, g.z + D / 2) > 0.5,
    )
  })
  upper.forEach((u) => {
    const onGround = ground.some(
      (g) => g.kind !== 'deck' &&
        overlap(u.x - u.width / 2, u.x + u.width / 2, g.x - g.width / 2, g.x + g.width / 2) > 1 &&
        overlap(u.z - D / 2, u.z + D / 2, g.z - D / 2, g.z + D / 2) > 1,
    )
    const onCarport = carport && overlap(u.x - u.width / 2, u.x + u.width / 2, carport.x - cw / 2, carport.x + cw / 2) > 1 &&
      overlap(u.z - D / 2, u.z + D / 2, carport.z - D / 2, carport.z + D / 2) > 1
    u.pilotis = !onGround && !onCarport
    if (onCarport && carport) carport.covered = true
  })

  // limites construídos
  const xs: number[] = []
  const zs: number[] = []
  modules.forEach((m) => {
    xs.push(m.x - m.width / 2, m.x + m.width / 2)
    zs.push(m.z - D / 2, m.z + D / 2)
  })
  if (carport) {
    xs.push(carport.x - cw / 2)
    zs.push(carport.z + D / 2)
  }
  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  const minZ = Math.min(...zs)
  const maxZ = Math.max(...zs)

  // piscina ao lado do deck/térreo, na metade frontal do lote
  const pool = s.pool ? { x: maxX + 1.5 + 2, z: (maxZ + Math.max(minZ, maxZ - 9)) / 2, w: 4, d: Math.min(8.5, Math.max(6, maxZ - minZ - 1)) } : null
  if (pool) maxX = pool.x + pool.w / 2

  // lote: recuos laterais/fundos de 2 m e jardim frontal de 5 m
  minX -= 2
  maxX += 2
  const lot = { x: (minX + maxX) / 2, z: (minZ - 2 + maxZ + 5) / 2, w: maxX - minX, d: maxZ + 5 - (minZ - 2) }

  // centraliza o conjunto no lote
  const cx = lot.x
  const cz = lot.z
  modules.forEach((m) => {
    m.x -= cx
    m.z -= cz
  })
  const shift = (r: Rect) => ({ ...r, x: r.x - cx, z: r.z - cz })

  return {
    modules,
    carport: carport ? { ...shift(carport), covered: carport.covered } : null,
    pool: pool ? shift(pool) : null,
    lot: { ...lot, x: 0, z: 0 },
    radius: Math.hypot(lot.w, lot.d) / 2,
    height: twoFloors ? 2 : 1,
  }
}

/* ------------------------------------------------------------------ */
/* Estimativa                                                          */
/* ------------------------------------------------------------------ */

export function estimate(s: ConfigState) {
  const finish = FINISHES.find((f) => f.id === s.finish)!
  let built = 0
  let deck = 0
  let modules = 0
  MODULE_TYPES.forEach((t) => {
    const area = t.width * D * s.counts[t.kind]
    modules += s.counts[t.kind]
    if (t.built) built += area
    else deck += area
  })
  const extras = s.garage * GARAGE_PRICE_PER_SPACE + (s.pool ? POOL_PRICE : 0) + (s.solar ? SOLAR_PRICE : 0)
  const base = built * finish.pricePerM2 * (s.floors === 2 ? 1.06 : 1) + deck * DECK_PRICE_PER_M2 + extras
  const total = base * (1 + SITE_WORKS_FACTOR)
  const weeks = 14 + Math.ceil(modules * 0.6) + (s.floors === 2 ? 2 : 0) + (s.pool ? 1 : 0)
  return {
    finish,
    built,
    deck,
    modules,
    low: Math.round((total * 0.92) / 1000) * 1000,
    high: Math.round((total * 1.1) / 1000) * 1000,
    weeks,
  }
}

export function summary(s: ConfigState) {
  const e = estimate(s)
  const parts = MODULE_TYPES.filter((t) => s.counts[t.kind] > 0).map((t) => `${s.counts[t.kind]}× ${t.name}`)
  const extras = [
    s.garage ? `${s.garage} vaga(s) cobertas` : '',
    s.pool ? 'piscina' : '',
    s.solar ? 'energia solar' : '',
  ].filter(Boolean)
  return `${parts.join(', ')} · acabamento ${e.finish.name} · ${s.floors} pavimento(s) · ${e.built} m² construídos${e.deck ? ` + ${e.deck} m² de deck` : ''}${extras.length ? ` · ${extras.join(', ')}` : ''}`
}
