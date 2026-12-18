import { useSyncExternalStore } from 'react'
import {
  DECK_PRICE_PER_M2, FINISHES, GARAGE_MAX, GARAGE_PRICE_PER_SPACE, LOT_SETBACKS as SB, MODULE_DEPTH as D, MODULE_TYPES,
  SITE_WORKS_FACTOR,
  type FinishId, type ModuleKind,
} from '../data/content'
import { POOL_BY_LOTS, RANGE, SOLAR_BY_LOTS, sizeIndex } from '../data/pricing'
import { FOCUS_DEVELOPMENT, getDevelopment } from '../data/developments'
import { LOT_STATUS, type LotStatus } from './inventory'
import { readStudy } from './studyLink'

export type Slope = 'plano' | 'aclive' | 'declive'
export const SLOPE_LABEL: Record<Slope, string> = { plano: 'Plano', aclive: 'Aclive', declive: 'Declive' }

/**
 * Terreno informado pelo cliente (fora dos loteamentos): as quatro divisas como estão na matrícula
 * ou no levantamento, localização e, opcionalmente, o registro no cartório.
 */
export interface OwnLot {
  /** divisas em metros: frente (rua), fundos, lateral esquerda e direita (vistas da rua) */
  front: number
  back: number
  left: number
  right: number
  /** área registrada na matrícula (m²); sem ela, a área é estimada pelas medidas */
  deedArea?: number
  corner: boolean
  slope: Slope
  city: string
  address?: string
  registry?: string
  office?: string
}

/** Lote(s) reais escolhidos na planta de um empreendimento, ou o terreno próprio do cliente */
export interface SelectedLot {
  /** empreendimento (slug do registro) ou OWN_LOT ('proprio', ver ownLot.ts) */
  dev: string
  /** quadra como na planta: "7" ou "A" */
  q: string
  ns: number[]
  /** testada × profundidade (m) */
  w: number
  d: number
  area: number
  /** situação comercial na planilha (instantâneo no momento da escolha) */
  status?: LotStatus
  /** preço de tabela somado dos lotes (R$), quando informado na planilha */
  price?: number
  /** terreno próprio (dev = OWN_LOT): sem quadra/lote; w × d é o retângulo útil das divisas */
  own?: OwnLot
}

/** Nome legível do terreno: "Bougainvillea, Quadra 27, lote 05" ou "Terreno próprio em Garanhuns, PE" */
export function lotLabel(lot: SelectedLot) {
  if (lot.own) return `Terreno próprio em ${lot.own.city}`
  const name = (getDevelopment(lot.dev) ?? FOCUS_DEVELOPMENT).name
  const ns = [...lot.ns].sort((a, b) => a - b).map((n) => String(n).padStart(2, '0')).join(', ')
  return `${name}, Quadra ${lot.q}, ${lot.ns.length > 1 ? 'lotes' : 'lote'} ${ns}`
}

/** Porte do terreno em lotes-padrão (10 × 20 m): define a escala de piscina e usina solar */
export const lotScale = (lot: SelectedLot | null) =>
  !lot ? 1 : lot.own ? Math.min(4, Math.max(1, Math.round(lot.area / 200))) : lot.ns.length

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

/**
 * Programas iniciais do modo sob medida. Nomeados pelo programa (não pelos modelos das Linhas),
 * para não confundir com a Residência Padrão/Dupla/Esquina; a área é recalculada ao vivo.
 */
export const PRESETS: { id: string; name: string; config: ConfigState }[] = [
  {
    id: 'compacto',
    name: '2 suítes e estúdio',
    config: { ...DEFAULT_CONFIG, counts: { core: 1, living: 1, suite: 2, studio: 1, deck: 1 }, garage: 2 },
  },
  {
    id: 'familia',
    name: '4 suítes e 2 estúdios',
    config: { ...DEFAULT_CONFIG, counts: { core: 2, living: 2, suite: 4, studio: 2, deck: 1 }, garage: 3 },
  },
  {
    id: 'amplo',
    name: '6 suítes, 4 livings e usina solar',
    config: { ...DEFAULT_CONFIG, counts: { core: 2, living: 4, suite: 6, studio: 2, deck: 2 }, garage: 3, solar: true },
  },
]

// um link de estudo (?estudo=) reabre exatamente o projeto enviado
let state: ConfigState = readStudy() ?? DEFAULT_CONFIG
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
  /** girado 90°: a largura corre na profundidade do lote e o vidro olha para a lateral (implantação linear) */
  rot?: boolean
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
  /** fração do lote livre de construção, carport e piscina (só no lote real) */
  permeable: number | null
  poolFits: boolean
}

export interface Massing {
  /** frontal: barras na testada · linear: fita na profundidade (lotes estreitos) */
  mode: 'frontal' | 'linear'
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

/** Meias-dimensões em planta (módulo girado: a largura corre na profundidade do lote). */
export const halfX = (m: PlacedModule) => (m.rot ? D / 2 : m.width / 2)
export const halfZ = (m: PlacedModule) => (m.rot ? m.width / 2 : D / 2)

interface Placement {
  modules: PlacedModule[]
  carport: (Rect & { covered: boolean }) | null
}

const modulesOf = (s: ConfigState) => {
  const list = (k: ModuleKind) => Array.from({ length: s.counts[k] }, () => k)
  const privateKinds = [...list('suite'), ...list('studio')]
  const socialKinds = [...list('living'), ...list('core')]
  const twoFloors = s.floors === 2 && privateKinds.length > 0 && socialKinds.length > 0
  return { list, privateKinds, socialKinds, twoFloors }
}

/**
 * Implantação frontal, calibrada pelas perspectivas do Bougainvillea:
 *  - térreo social (living + core) em barras; decks prolongam a barra frontal (ou a dos fundos, no lote real);
 *  - carport à esquerda da barra frontal;
 *  - no sobrado, o bloco íntimo sobe, cobre o carport e avança em balanço sobre a fachada,
 *    com varanda e guarda-corpo de vidro nas suítes frontais.
 */
function placeFrontal(s: ConfigState, buildW: number): Placement {
  const { list, privateKinds, socialKinds, twoFloors } = modulesOf(s)
  const real = !!s.lot
  const cw = s.garage * 3
  const groundKinds = twoFloors ? socialKinds : [...socialKinds, ...privateKinds]
  const groundRows = real ? packRows(groundKinds, Math.max(3, buildW - cw)) : packRows(groundKinds, 13.5)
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
          key: `${level}-${r}-${kind}-${i}`, kind, x: x + w / 2, z: -r * D + zShift, level, width: w,
          edgeL: i === 0, edgeR: i === row.length - 1, balcony: level === 1 && r === 0 && kind === 'suite',
          top: true, pilotis: false,
        })
        x += w
      })
    })
  }
  // barras do térreo; sem lote real, alternadas em 1,5 m para quebrar a volumetria
  placeRows(groundRows, 0, (r) => (!real && r % 2 ? 1.5 : 0), 0)
  if (twoFloors) {
    const front = lengthOf(groundRows[0])
    const upperRows = real ? packRows(privateKinds, Math.max(4.5, buildW)) : packRows(privateKinds, Math.max(9, front + cw))
    // o bloco íntimo começa sobre o carport (ou avança 1,5 m em balanço lateral)
    placeRows(upperRows, 1, () => (cw ? -cw : real ? 0 : -1.5), real ? 1 : 1.5)
  }
  return { modules, carport: cw ? { x: -cw / 2, z: 0, w: cw, d: D, covered: false } : null }
}

/**
 * Implantação linear para lotes estreitos (faixa edificável < 2 módulos de largura, ex.: lote de 10 m):
 * os módulos giram 90° e formam uma fita ao longo da profundidade, com a fachada de vidro voltada ao
 * recuo lateral livre. O carport ocupa a frente; no sobrado, o bloco íntimo começa sobre ele e
 * avança 1 m em balanço sobre o recuo frontal.
 */
function placeLinear(s: ConfigState): Placement {
  const { list, privateKinds, socialKinds, twoFloors } = modulesOf(s)
  const cw = s.garage * 3
  const carport = cw ? { x: cw / 2, z: -D / 2, w: cw, d: D, covered: false } : null
  const modules: PlacedModule[] = []
  const bar = (kinds: ModuleKind[], level: 0 | 1, z0: number) => {
    let z = z0
    kinds.forEach((kind, i) => {
      const w = widthOf(kind)
      modules.push({
        key: `${level}-L-${kind}-${i}`, kind, x: D / 2, z: z - w / 2, level, width: w, rot: true,
        edgeL: i === 0, edgeR: i === kinds.length - 1, balcony: level === 1 && i === 0 && kind === 'suite',
        top: true, pilotis: false,
      })
      z -= w
    })
  }
  bar([...(twoFloors ? socialKinds : [...socialKinds, ...privateKinds]), ...list('deck')], 0, carport ? -D : 0)
  if (twoFloors) bar(privateKinds, 1, 1)
  return { modules, carport }
}

/**
 * Motor de implantação. Sem lote real, usa a implantação frontal num terreno genérico.
 * Com lote real, respeita a faixa edificável (recuos), testa a implantação frontal e, se o
 * programa não couber e o lote for estreito, a implantação linear — escolhendo a que cabe.
 */
export function layoutMassing(s: ConfigState): Massing {
  const real = !!s.lot
  const buildW = real ? s.lot!.w - 2 * SB.side : Infinity
  const buildD = real ? s.lot!.d - SB.front - SB.back : Infinity
  const frontal = resolve(s, placeFrontal(s, buildW), 'frontal', buildW, buildD)
  if (!real || frontal.fit.fits || buildW < D) return frontal
  const linear = resolve(s, placeLinear(s), 'linear', buildW, buildD)
  return linear.fit.fits ? linear : frontal
}

const overlapsXZ = (a: { x0: number; x1: number; z0: number; z1: number }, b: { x0: number; x1: number; z0: number; z1: number }, min: number) =>
  overlap(a.x0, a.x1, b.x0, b.x1) > min && overlap(a.z0, a.z1, b.z0, b.z1) > min
const box = (m: PlacedModule) => ({ x0: m.x - halfX(m), x1: m.x + halfX(m), z0: m.z - halfZ(m), z1: m.z + halfZ(m) })
const rbox = (r: Rect) => ({ x0: r.x - r.w / 2, x1: r.x + r.w / 2, z0: r.z - r.d / 2, z1: r.z + r.d / 2 })

/** Etapa comum: coberturas expostas, pilotis, verificação da faixa edificável, piscina e enquadramento. */
function resolve(s: ConfigState, { modules, carport }: Placement, mode: Massing['mode'], buildW: number, buildD: number): Massing {
  const real = !!s.lot
  const twoFloors = modules.some((m) => m.level === 1)
  const ground = modules.filter((m) => m.level === 0)
  const upper = modules.filter((m) => m.level === 1)
  ground.forEach((g) => {
    g.top = !upper.some((u) => overlapsXZ(box(u), box(g), 0.5))
  })
  upper.forEach((u) => {
    const onGround = ground.some((g) => g.kind !== 'deck' && overlapsXZ(box(u), box(g), 1))
    const onCarport = !!carport && overlapsXZ(box(u), rbox(carport), 1)
    u.pilotis = !onGround && !onCarport
    if (onCarport && carport) carport.covered = true
  })

  // limites construídos (o térreo define o recuo frontal; o balanço superior pode avançar sobre ele)
  const boxes = modules.map(box)
  if (carport) boxes.push(rbox(carport))
  const groundBoxes = [...ground.map(box), ...(carport ? [rbox(carport)] : [])]
  let minX = Math.min(...boxes.map((b) => b.x0))
  let maxX = Math.max(...boxes.map((b) => b.x1))
  const minZ = Math.min(...boxes.map((b) => b.z0))
  const maxZ = Math.max(...boxes.map((b) => b.z1))
  const groundFront = Math.max(...groundBoxes.map((b) => b.z1))
  const usedW = maxX - minX
  const usedD = groundFront - minZ

  const footprint = ground.reduce((a, m) => a + m.width * D, 0) + (carport ? carport.w * carport.d : 0)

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
  const ext = Math.max(lot.w / 2, lot.d / 2, ...modules.map((m) => Math.max(Math.abs(m.x) + halfX(m), Math.abs(m.z) + halfZ(m))))
  const poolArea = pool ? pool.w * pool.d : 0

  return {
    mode,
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
      permeable: real ? Math.max(0, 1 - (footprint + poolArea) / lotArea) : null,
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
  rangeLow: RANGE.low,
  rangeHigh: RANGE.high,
  baseWeeks: 14,
  weeksPerModule: 0.6,
  twoFloorWeeks: 2,
  poolWeeks: 1,
} as const

export interface BudgetLine {
  id: string
  label: string
  /** memória de cálculo exibida ao cliente */
  detail: string
  value: number
}

/**
 * Orçamento paramétrico item a item. É a fonte única da faixa de investimento:
 * a soma das linhas é exatamente o total sobre o qual a faixa é aplicada.
 */
export function budget(s: ConfigState) {
  const finish = FINISHES.find((f) => f.id === s.finish)!
  const lines: BudgetLine[] = []
  let built = 0
  let deck = 0
  let modules = 0
  MODULE_TYPES.forEach((t) => {
    const n = s.counts[t.kind]
    if (!n) return
    const area = t.width * D * n
    modules += n
    if (t.built) {
      built += area
      lines.push({ id: t.kind, label: `${n}× ${t.name}`, detail: `${area} m² × ${brlInt(finish.pricePerM2)}/m²`, value: area * finish.pricePerM2 })
    } else {
      deck += area
      lines.push({ id: t.kind, label: `${n}× ${t.name}`, detail: `${area} m² × ${brlInt(DECK_PRICE_PER_M2)}/m²`, value: area * DECK_PRICE_PER_M2 })
    }
  })
  if (s.floors === 2) {
    const k = ESTIMATE.twoFloorFactor - 1
    lines.push({ id: 'sobrado', label: 'Estrutura de sobrado', detail: `+${Math.round(k * 100)}% sobre a área construída`, value: built * finish.pricePerM2 * k })
  }
  if (s.garage) lines.push({ id: 'garagem', label: 'Garagem coberta', detail: `${s.garage} vaga(s) × ${brlInt(GARAGE_PRICE_PER_SPACE)}`, value: s.garage * GARAGE_PRICE_PER_SPACE })
  // mesmo porte e preço do modo Linhas: a referência é a quantidade de lotes escolhida na planta
  const size = sizeIndex(lotScale(s.lot))
  const sizeNote = `porte de ${['1 lote', '2 lotes', '4 lotes'][size]}`
  if (s.pool) lines.push({ id: 'piscina', label: 'Piscina aquecida', detail: sizeNote, value: POOL_BY_LOTS[size] })
  if (s.solar) lines.push({ id: 'solar', label: 'Usina fotovoltaica', detail: sizeNote, value: SOLAR_BY_LOTS[size] })
  const subtotal = lines.reduce((a, l) => a + l.value, 0)
  const siteWorks = subtotal * SITE_WORKS_FACTOR
  lines.push({ id: 'obras', label: 'Obras complementares', detail: `+${Math.round(SITE_WORKS_FACTOR * 100)}%: fundação, transporte, içamento e ligações`, value: siteWorks })
  const total = subtotal + siteWorks
  // terreno: preço da tabela comercial, só quando o lote está disponível
  const land = s.lot?.status === 'disponivel' && s.lot.price ? s.lot.price : null
  return { finish, lines, built, deck, modules, total, land }
}

const brlInt = (v: number) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`

export function estimate(s: ConfigState) {
  const { finish, built, deck, modules, total, land } = budget(s)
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
    total,
    land,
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
    ? ` · ${lotLabel(s.lot)} (${s.lot.area} m², ${s.lot.w} × ${s.lot.d} m${s.lot.status ? `, ${LOT_STATUS[s.lot.status].label.toLowerCase()}` : ''}${e.land ? `, terreno ${brlInt(e.land)} na tabela` : ''})`
    : ''
  return `${parts.join(', ')} · acabamento ${e.finish.name} · ${s.floors} pavimento(s) · ${e.built} m² construídos${e.deck ? ` + ${e.deck} m² de deck` : ''}${extras.length ? ` · ${extras.join(', ')}` : ''}${lot}`
}
