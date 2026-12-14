import { useSyncExternalStore } from 'react'
import {
  DECK_PRICE_PER_M2, FINISHES, GARAGE_MAX, GARAGE_PRICE_PER_SPACE, LOT_SETBACKS as SB, MODULE_DEPTH as D, MODULE_TYPES,
  POOL_PRICE, SITE_WORKS_FACTOR, SOLAR_PRICE,
  type FinishId, type ModuleKind,
} from '../data/content'

/** Lote(s) reais do Bougainville escolhidos na planta */
export interface SelectedLot {
  q: number
  ns: number[]
  /** testada × profundidade (m) */
  w: number
  d: number
  area: number
}

export interface ConfigState {
  counts: Record<ModuleKind, number>
  finish: FinishId
  floors: 1 | 2
  /** vagas cobertas (carport) */
  garage: number
  pool: boolean
  solar: boolean
  lot: SelectedLot | null
}

const EMPTY: Record<ModuleKind, number> = { core: 0, living: 0, suite: 0, studio: 0, deck: 0 }

export const DEFAULT_CONFIG: ConfigState = {
  counts: { core: 1, living: 1, suite: 2, studio: 1, deck: 1 },
  finish: 'graphite',
  floors: 2,
  garage: 2,
  pool: true,
  solar: false,
  lot: null,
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
    configStore.set((s) => {
      const counts = { ...s.counts, [kind]: Math.min(t.max, Math.max(t.min, s.counts[kind] + delta)) }
      // sem suíte/studio não há o que elevar: volta ao térreo para não exibir estado inválido
      const floors = counts.suite + counts.studio === 0 ? 1 : s.floors
      return { counts, floors }
    })
  },
  setGarage(delta: number) {
    configStore.set((s) => ({ garage: Math.min(GARAGE_MAX, Math.max(0, s.garage + delta)) }))
  },
  reset() {
    configStore.set((st) => ({ ...DEFAULT_CONFIG, lot: st.lot }))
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

export interface Fit {
  /** implantação no lote real escolhido */
  real: boolean
  /** faixa edificável (testada e profundidade descontados os recuos) */
  buildW: number
  buildD: number
  usedW: number
  usedD: number
  fits: boolean
  /** projeção no térreo (módulos + carport) */
  footprint: number
  /** taxa de ocupação e coeficiente de aproveitamento (só no lote real) */
  occupancy: number | null
  far: number | null
  poolFits: boolean
}

export interface Massing {
  modules: PlacedModule[]
  carport: (Rect & { covered: boolean }) | null
  pool: Rect | null
  lot: Rect
  /** faixa edificável (recuos) — desenhada no terreno quando o lote é real */
  envelope: Rect | null
  /** raio do conjunto (para enquadramento da câmera) */
  radius: number
  height: number
  fit: Fit
}

const widthOf = (k: ModuleKind) => MODULE_TYPES.find((m) => m.kind === k)!.width
const lengthOf = (ks: ModuleKind[]) => ks.reduce((a, k) => a + widthOf(k), 0)

/** Quebra gulosa da sequência em barras de até `limit` metros (módulo maior que o limite fica sozinho). */
function splitRows(kinds: ModuleKind[], limit: number): ModuleKind[][] {
  const rows: ModuleKind[][] = [[]]
  let len = 0
  kinds.forEach((k) => {
    const w = widthOf(k)
    const row = rows[rows.length - 1]
    if (row.length && len + w > limit + 0.01) {
      rows.push([k])
      len = w
    } else {
      row.push(k)
      len += w
    }
  })
  return rows
}

/**
 * Distribui os módulos no menor número de barras que respeita `maxLen` e, entre essas,
 * escolhe o menor comprimento de barra (barras equilibradas, ex.: 30 m → 12 + 12 + 6, não 6 + 6 + 9 + 3).
 */
function packRows(kinds: ModuleKind[], maxLen: number): ModuleKind[][] {
  if (!kinds.length) return []
  const best = splitRows(kinds, maxLen)
  const total = lengthOf(kinds)
  for (let limit = total / best.length; limit < maxLen; limit += 0.5) {
    const rows = splitRows(kinds, limit)
    if (rows.length <= best.length) return rows
  }
  return best
}

const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0)

/**
 * Implantação calibrada pelas perspectivas do Bougainville:
 *  - térreo social (living + core) em barras; decks prolongam a barra frontal (ou a dos fundos, no lote real);
 *  - carport à esquerda da barra frontal;
 *  - no sobrado, o bloco íntimo sobe, cobre o carport e avança em balanço sobre a fachada,
 *    com varanda e guarda-corpo de vidro nas suítes frontais;
 *  - com lote real: barras limitadas à faixa edificável (recuos), piscina no quintal e
 *    verificação de ocupação.
 */
export function layoutMassing(s: ConfigState): Massing {
  const list = (k: ModuleKind) => Array.from({ length: s.counts[k] }, () => k)
  const privateKinds = [...list('suite'), ...list('studio')]
  const socialKinds = [...list('living'), ...list('core')]
  const twoFloors = s.floors === 2 && privateKinds.length > 0 && socialKinds.length > 0
  const real = !!s.lot
  const buildW = real ? s.lot!.w - 2 * SB.side : Infinity
  const buildD = real ? s.lot!.d - SB.front - SB.back : Infinity

  const cw = s.garage * 3
  const groundKinds = twoFloors ? socialKinds : [...socialKinds, ...privateKinds]
  const groundRows = real
    ? packRows(groundKinds, Math.max(3, buildW - cw))
    : packRows(groundKinds, 13.5)
  if (!groundRows.length) groundRows.push([])
  // no lote real o deck vai para os fundos, voltado ao quintal e à piscina
  groundRows[real ? groundRows.length - 1 : 0].push(...list('deck'))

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

  // barras do térreo; sem lote real, alternadas em 1,5 m para quebrar a volumetria
  placeRows(groundRows, 0, (r) => (!real && r % 2 ? 1.5 : 0), 0)

  if (twoFloors) {
    const front = lengthOf(groundRows[0])
    const upperRows = real
      ? packRows(privateKinds, Math.max(4.5, buildW))
      : packRows(privateKinds, Math.max(9, front + cw))
    // o bloco íntimo começa sobre o carport (ou avança 1,5 m em balanço lateral)
    placeRows(upperRows, 1, () => (cw ? -cw : real ? 0 : -1.5), real ? 1 : 1.5)
  }

  const carport = cw ? { x: -cw / 2, z: 0, w: cw, d: D, covered: false } : null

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

  // limites construídos (o térreo define o recuo frontal; o balanço superior pode avançar sobre ele)
  const xs: number[] = []
  const zs: number[] = []
  const gz: number[] = []
  modules.forEach((m) => {
    xs.push(m.x - m.width / 2, m.x + m.width / 2)
    zs.push(m.z - D / 2, m.z + D / 2)
    if (m.level === 0) gz.push(m.z + D / 2)
  })
  if (carport) {
    xs.push(carport.x - cw / 2)
    zs.push(carport.z + D / 2)
    gz.push(carport.z + D / 2)
  }
  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  const minZ = Math.min(...zs)
  const maxZ = Math.max(...zs)
  const groundFront = Math.max(...gz)
  const usedW = maxX - minX
  const usedD = groundFront - minZ

  const footprint = ground.reduce((a, m) => a + m.width * D, 0) + (carport ? cw * D : 0)

  let lot: Rect
  let envelope: Rect | null = null
  let pool: Rect | null = null
  let poolFits = true

  if (real) {
    const L = s.lot!
    const left = minX - SB.side
    const front = groundFront + SB.front
    lot = { x: left + L.w / 2, z: front - L.d / 2, w: L.w, d: L.d }
    envelope = { x: left + SB.side + buildW / 2, z: front - SB.front - buildD / 2, w: buildW, d: buildD }
    if (s.pool) {
      // piscina no quintal (fundos) ou na lateral livre
      const back = lot.z - L.d / 2
      const yard = minZ - back
      const sideFree = left + L.w - maxX
      if (yard >= 4.6) {
        const pw = Math.min(9, L.w - 2.4)
        const pd = Math.min(4, yard - 1.6)
        pool = { x: lot.x, z: back + 0.8 + pd / 2, w: pw, d: pd }
      } else if (sideFree >= 5) {
        const pw = Math.min(4, sideFree - 1.2)
        pool = { x: maxX + 0.6 + pw / 2, z: (groundFront + minZ) / 2, w: pw, d: Math.min(8, usedD - 1) }
      } else {
        poolFits = false
      }
    }
  } else {
    // piscina ao lado do deck/térreo, na metade frontal do lote
    pool = s.pool ? { x: maxX + 1.5 + 2, z: (maxZ + Math.max(minZ, maxZ - 9)) / 2, w: 4, d: Math.min(8.5, Math.max(6, maxZ - minZ - 1)) } : null
    if (pool) maxX = pool.x + pool.w / 2
    // lote genérico: recuos laterais/fundos de 2 m e jardim frontal de 5 m
    minX -= 2
    maxX += 2
    lot = { x: (minX + maxX) / 2, z: (minZ - 2 + maxZ + 5) / 2, w: maxX - minX, d: maxZ + 5 - (minZ - 2) }
  }

  // centraliza o conjunto no lote
  const cx = lot.x
  const cz = lot.z
  modules.forEach((m) => {
    m.x -= cx
    m.z -= cz
  })
  const shift = (r: Rect) => ({ ...r, x: r.x - cx, z: r.z - cz })

  const lotArea = s.lot?.area ?? 0
  const builtArea = modules.filter((m) => m.kind !== 'deck').reduce((a, m) => a + m.width * D, 0)
  // no lote real, o enquadramento cobre o terreno e qualquer volume que o exceda
  const ext = Math.max(
    lot.w / 2,
    lot.d / 2,
    ...modules.map((m) => Math.max(Math.abs(m.x) + m.width / 2, Math.abs(m.z) + D / 2)),
  )

  return {
    modules,
    carport: carport ? { ...shift(carport), covered: carport.covered } : null,
    pool: pool ? shift(pool) : null,
    lot: { ...lot, x: 0, z: 0 },
    envelope: envelope ? shift(envelope) : null,
    radius: real ? Math.max(14, ext * 1.3 + 4) : Math.hypot(lot.w, lot.d) / 2,
    height: twoFloors ? 2 : 1,
    fit: {
      real,
      buildW,
      buildD,
      usedW,
      usedD,
      fits: !real || (usedW <= buildW + 0.01 && usedD <= buildD + 0.01),
      footprint,
      occupancy: real ? footprint / lotArea : null,
      far: real ? builtArea / lotArea : null,
      poolFits,
    },
  }
}

/* ------------------------------------------------------------------ */
/* Estimativa                                                          */
/* ------------------------------------------------------------------ */

/** Premissas da estimativa — fonte única para o cálculo e para o texto exibido ao usuário */
export const ESTIMATE = {
  twoFloorFactor: 1.06,
  rangeLow: 0.92,
  rangeHigh: 1.1,
  baseWeeks: 14,
  weeksPerModule: 0.6,
  twoFloorWeeks: 2,
  poolWeeks: 1,
} as const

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
  const base = built * finish.pricePerM2 * (s.floors === 2 ? ESTIMATE.twoFloorFactor : 1) + deck * DECK_PRICE_PER_M2 + extras
  const total = base * (1 + SITE_WORKS_FACTOR)
  const weeks =
    ESTIMATE.baseWeeks +
    Math.ceil(modules * ESTIMATE.weeksPerModule) +
    (s.floors === 2 ? ESTIMATE.twoFloorWeeks : 0) +
    (s.pool ? ESTIMATE.poolWeeks : 0)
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
  const extras = [
    s.garage ? `${s.garage} vaga(s) cobertas` : '',
    s.pool ? 'piscina' : '',
    s.solar ? 'energia solar' : '',
  ].filter(Boolean)
  const lot = s.lot
    ? ` · Bougainville, Quadra ${s.lot.q}, ${s.lot.ns.length > 1 ? 'lotes' : 'lote'} ${[...s.lot.ns].sort((a, b) => a - b).map((n) => String(n).padStart(2, '0')).join(', ')} (${s.lot.area} m², ${s.lot.w} × ${s.lot.d} m)`
    : ''
  return `${parts.join(', ')} · acabamento ${e.finish.name} · ${s.floors} pavimento(s) · ${e.built} m² construídos${e.deck ? ` + ${e.deck} m² de deck` : ''}${extras.length ? ` · ${extras.join(', ')}` : ''}${lot}`
}
