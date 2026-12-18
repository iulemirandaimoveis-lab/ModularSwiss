import type { TechId } from '../data/chalets'
import type { resolve } from './chalet'
import { boxInside, implant, type Box, type Implant, type P, type SiteShape } from './siteGeo'

/** projeção de balanço frontal admitida sobre o recuo de frente (m) */
export const BALCONY_ALLOWANCE = 1.2

export type PoolSpot = 'frente' | 'fundos' | 'lateral' | 'fora'

const fmtM = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m`

/**
 * Composição da casa (volumes, deck, piscina) e implantação no terreno real. Função pura, sem three.js:
 * a cena 3D, a ficha e o PDF leem o mesmo resultado.
 */

type Est = ReturnType<typeof resolve>

/** altura da base (radier) sobre o terreno, em metros */
export const BASE_H = 0.45
export interface FrameGeo {
  W: number
  L: number
  knee: number
  rx: number
  rh: number
}

export interface Vol {
  w: number
  l: number
  x: number
  z: number
  /** cota da base do volume acima do piso térreo (0 = térreo) */
  y0: number
  h: number
  /** lado "externo" para beiral e parede de pedra; 0 = volume isolado */
  side: -1 | 0 | 1
  walls: 'both' | 'outer'
  stone?: boolean
  brises?: boolean
  solar?: boolean
  chimney?: boolean
  /** projeção frontal sem apoio (balanço) — gera vigas aparentes */
  cantilever?: number
}

export interface ChaletLayout {
  frame: FrameGeo | null
  volumes: Vol[]
  houseZ: number
  front: number
  width: number
  top: number
  /** terreno real no sistema local e a posição da casa nele */
  site: SiteShape
  implant: Implant
  /** retângulo do terreno no espaço da cena (casa na origem) */
  lotBox: Box
  /** adaptações do lazer ao terreno real, em linguagem de ficha */
  yardNotes: string[]
  /** pegada da casa (volumes fechados) no espaço da cena */
  body: Box
  /** totem na frente do lote, junto à divisa esquerda */
  totem: [number, number, number]
  /** onde a piscina ficou: na frente (catálogo), adaptada aos fundos ou à lateral, ou fora (sem espaço) */
  pool: { w: number; d: number; x: number; z: number; at: PoolSpot }
  deck: { w: number; d: number; x: number; z: number }
}

const H1 = 3.2

function quadradoVolumes(sil: string, W: number, L: number, houseZ: number, tech: Set<TechId>): Vol[] {
  const front = houseZ + L / 2
  const up = H1 + 0.12
  const solar = tech.has('solar')
  const chimney = tech.has('lareira')
  if (sil === 'patio') {
    const wa = W * 0.56
    const wb = W - wa
    return [
      { w: wa, l: L, x: -W / 2 + wa / 2, z: houseZ, y0: 0, h: H1, side: 0, walls: 'both', stone: true, chimney },
      { w: wb, l: L * 0.5, x: W / 2 - wb / 2, z: houseZ - L / 4, y0: 0, h: H1, side: 0, walls: 'both' },
      { w: wa, l: L * 0.82, x: -W / 2 + wa / 2, z: houseZ - L * 0.09, y0: up, h: 3.0, side: 0, walls: 'both', solar, brises: W > 12 },
    ]
  }
  if (sil === 'escalonado') {
    const wu = W * 0.58
    return [
      { w: W, l: L, x: 0, z: houseZ, y0: 0, h: H1, side: 0, walls: 'both', stone: true, chimney },
      { w: wu, l: L * 0.68, x: -W / 2 + wu / 2 + 0.4, z: houseZ - L * 0.16, y0: up, h: 3.0, side: 0, walls: 'both', solar, brises: W > 12 },
    ]
  }
  // balanço frontal (padrão)
  const wu = W * 0.82
  const lu = L * 0.78
  return [
    { w: W, l: L, x: 0, z: houseZ, y0: 0, h: H1, side: 0, walls: 'both', stone: true, chimney },
    { w: wu, l: lu, x: W * 0.09, z: front + 2.4 - lu / 2, y0: up, h: 3.0, side: 0, walls: 'both', solar, brises: W > 12, cantilever: 2.4 },
  ]
}

export function chaletLayout(e: Pick<Est, 'model' | 'silhouette' | 'lot'>, tech: Set<TechId>): ChaletLayout {
  const m = e.model
  const W = m.geo.frameW
  const L = m.geo.frameL
  // a casa fica sempre na origem da cena (a câmera a enquadra); é o terreno que se posiciona em volta dela
  const houseZ = 3 - L / 2
  let frame: FrameGeo | null = null
  let volumes: Vol[]
  let top: number

  if (m.line === 'chale') {
    const rh = (m.height ?? 7.5) - BASE_H - 0.22 - 0.25
    frame = { W, L, knee: Math.min(e.silhouette.knee, rh - 2), rx: e.silhouette.ridge * W, rh }
    top = rh
    let cursorL = -W / 2
    let cursorR = W / 2
    volumes = m.geo.wings.map((wg, i): Vol => {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1
      const x = side === -1 ? cursorL - wg.w / 2 : cursorR + wg.w / 2
      if (side === -1) cursorL -= wg.w
      else cursorR += wg.w
      return { ...wg, x, z: houseZ - L / 2 + wg.l / 2, y0: 0, h: H1, side, walls: 'outer', stone: side === -1, brises: m.lots === 4 }
    })
  } else {
    volumes = quadradoVolumes(e.silhouette.id, W, L, houseZ, tech)
    top = H1 * 2 + 0.4
  }

  const xs = [...volumes.flatMap((v) => [v.x - v.w / 2, v.x + v.w / 2]), ...(frame ? [-W / 2, W / 2] : [])]
  const width = Math.max(...xs) - Math.min(...xs)
  const front = houseZ + L / 2
  const [pd, pw] = m.geo.pool
  const deckD = m.lots === 1 ? 3.4 : m.lots === 2 ? 4.4 : 5.2
  const deckW = Math.min(e.lot.w - 1, Math.max(W + 1, width * (m.lots === 1 ? 1 : 0.86)))
  const extra = m.lots === 1 ? 0 : 0.4
  let deck = { w: deckW, d: deckD, x: 0, z: front + deckD / 2 + extra }
  let pool = { w: pw, d: pd, x: m.lots === 1 ? W / 2 - pw / 2 - 0.4 : m.lots === 2 ? 0.8 : 2.5, z: front + 0.9 + pd / 2 + extra, at: 'frente' as PoolSpot }
  const hasPool = tech.has('piscina')
  const hasSpa = tech.has('wellness')
  // pegadas reais no chão: escada e balizadores à frente do deck (+1,05 m); borda de pedra da piscina (+0,35 m)
  const deckBox = (d: typeof deck): Box => ({ x0: d.x - d.w / 2, x1: d.x + d.w / 2, z0: d.z - d.d / 2, z1: d.z + d.d / 2 + 1.05 })
  const poolBox = (p: typeof pool): Box => ({
    x0: p.x - p.w / 2 - 0.35 - (hasSpa ? 2.6 : 0), x1: p.x + p.w / 2 + 0.35, z0: p.z - p.d / 2 - 0.35, z1: p.z + p.d / 2 + 0.35,
  })

  // implantação no terreno real: a casa respeita os recuos; deck e piscina podem ocupar o recuo de frente
  // balanço frontal: até BALCONY_ALLOWANCE sobre o recuo de frente, como os códigos de obras costumam
  // admitir para sacadas e marquises (validado no regulamento do empreendimento)
  const zs = [
    ...volumes.flatMap((v) => [v.z - v.l / 2, v.z + v.l / 2 - Math.min(v.cantilever ?? 0, BALCONY_ALLOWANCE)]),
    ...(frame ? [houseZ - L / 2, houseZ + L / 2] : []),
  ]
  const body: Box = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }
  const db = deckBox(deck)
  const pb = poolBox(pool)
  const yard: Box = hasPool || hasSpa
    ? { x0: Math.min(db.x0, pb.x0), x1: Math.max(db.x1, pb.x1), z0: Math.min(db.z0, pb.z0), z1: Math.max(db.z1, pb.z1) }
    : db
  const site = e.lot.shape
  const imp = implantCached(site, body, yard)
  const [ax, az] = imp.at
  const hull: P[] = site.hull.map(([x, z]) => [x - ax, z - az])
  const yardNotes: string[] = []

  // o lazer não coube como no catálogo: deck encurta até 1,5 m; a piscina vai para os fundos ou a lateral
  if (!imp.yardFits && imp.level !== 'excede') {
    let lo = 1.5
    let hi = deckD
    const at = (d: number) => ({ ...deck, d, z: front + d / 2 + extra })
    if (!boxInside(hull, deckBox(at(hi)))) {
      for (let k = 0; k < 12; k++) {
        const mid = (lo + hi) / 2
        if (boxInside(hull, deckBox(at(mid)))) lo = mid
        else hi = mid
      }
      deck = at(Math.round(lo * 10) / 10)
      yardNotes.push(`deck frontal reduzido para ${fmtM(deck.d)} de profundidade`)
    }
    if (hasPool || hasSpa) {
      const front0 = { ...pool, z: front + 0.9 + pd / 2 + extra }
      // frente, colada ao deck da casa (0,4 m de passeio): a mesma posição do catálogo, só mais recuada
      const frontTight = { ...pool, z: front + 0.4 + 0.35 + pd / 2 }
      const backSpot = { ...pool, x: 0, z: body.z0 - 1.2 - pd / 2, at: 'fundos' as PoolSpot }
      const sideR = { ...pool, x: body.x1 + 1.2 + pw / 2, z: houseZ, at: 'lateral' as PoolSpot }
      const sideL = { ...pool, x: body.x0 - 1.2 - pw / 2 - (hasSpa ? 2.6 : 0), z: houseZ, at: 'lateral' as PoolSpot }
      const spot = [front0, frontTight, backSpot, sideR, sideL].find((p) => boxInside(hull, poolBox(p)))
      if (spot) {
        pool = spot
        if (spot.at !== 'frente') yardNotes.push(`piscina ${spot.at === 'fundos' ? 'nos fundos' : 'na lateral'} da casa`)
      } else {
        pool = { ...pool, at: 'fora' }
        yardNotes.push('piscina sem espaço no terreno: definida no estudo técnico')
      }
    }
  }

  const lotBox: Box = { x0: Math.min(...hull.map((p) => p[0])), x1: Math.max(...hull.map((p) => p[0])), z0: Math.min(...hull.map((p) => p[1])), z1: Math.max(...hull.map((p) => p[1])) }
  return { frame, volumes, houseZ, front, width, top, deck, pool, site, implant: imp, lotBox, body, yardNotes, totem: totemSpot(site, imp.at) }
}

/** ponto a 1,4 m para dentro da frente, perto da divisa esquerda (dentro do polígono, mesmo irregular) */
function totemSpot(site: SiteShape, at: P): [number, number, number] {
  const fronts = site.edges.filter((e) => e.kind === 'frente')
  const e = fronts.length ? fronts.reduce((a, b) => (a.len >= b.len ? a : b)) : site.edges[0]
  // aresta anti-horária: de a para b anda da esquerda para a direita de quem olha da rua
  const [L, R] = e.a[0] <= e.b[0] ? [e.a, e.b] : [e.b, e.a]
  const t = Math.min(0.45, 1.6 / Math.max(1, e.len))
  const px = L[0] + (R[0] - L[0]) * t
  const pz = L[1] + (R[1] - L[1]) * t
  const len = e.len || 1
  // normal interna da frente
  const nx = -(R[1] - L[1]) / len
  const nz = (R[0] - L[0]) / len
  const s = nz < 0 ? 1.4 : -1.4
  return [px + nx * s - at[0], 0, pz + nz * s - at[1]]
}

// a busca da implantação roda a cada mudança de acabamento: memoriza pelo terreno e pela volumetria
const memo = new Map<string, Implant>()
function implantCached(site: SiteShape, body: Box, yard: Box): Implant {
  const key = JSON.stringify([site.hull, body, yard])
  let v = memo.get(key)
  if (!v) {
    v = implant(site, body, yard)
    if (memo.size > 64) memo.clear()
    memo.set(key, v)
  }
  return v
}


export interface Clearance {
  frente: number
  fundos: number
  esquerda: number
  direita: number
}

/**
 * Afastamentos reais da casa até as divisas (m), medidos no polígono do terreno: menor distância da
 * pegada da casa a cada divisa do tipo. Negativo = a casa passa da divisa.
 */
export function clearances(lay: ChaletLayout): Clearance {
  const [ax, az] = lay.implant.at
  const b = lay.body
  const corners: P[] = [[b.x0 + ax, b.z0 + az], [b.x1 + ax, b.z0 + az], [b.x1 + ax, b.z1 + az], [b.x0 + ax, b.z1 + az]]
  const out: Clearance = { frente: Infinity, fundos: Infinity, esquerda: Infinity, direita: Infinity }
  for (const e of lay.site.edges) {
    const dx = e.b[0] - e.a[0]
    const dz = e.b[1] - e.a[1]
    const L = Math.hypot(dx, dz) || 1
    // distância com sinal para dentro (polígono anti-horário: normal interna (-dz, dx))
    const d = Math.min(...corners.map((c) => ((c[0] - e.a[0]) * -dz + (c[1] - e.a[1]) * dx) / L))
    const key: keyof Clearance = e.kind === 'frente' ? 'frente' : e.kind === 'fundos' ? 'fundos' : dz / L > 0 ? 'direita' : 'esquerda'
    out[key] = Math.min(out[key], d)
  }
  for (const k of Object.keys(out) as (keyof Clearance)[]) out[k] = Number.isFinite(out[k]) ? Math.round(out[k] * 10) / 10 : 0
  return out
}


/** "frente 4,5 m, fundos 2 m, laterais 1,5 m e 1,5 m": a implantação em uma linha, para a ficha e o PDF */
export function clearanceText(c: Clearance) {
  return `frente ${fmtM(c.frente)}, fundos ${fmtM(c.fundos)}, laterais ${fmtM(c.esquerda)} (esq.) e ${fmtM(c.direita)} (dir.)`
}
