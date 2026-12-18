import { lotId, normQuadra } from './ids'
import { toLocal } from './siteGeo'

/**
 * Plantas reais dos loteamentos (Bougainvillea, Alto Bellevue…), extraídas dos PDFs em AutoCAD
 * (scripts/plantas). Coordenadas em metros, origem no canto superior esquerdo da planta.
 * Áreas e testadas são aproximadas (±3%): validar com a planta registrada antes de vender.
 * O caminho de cada planta vem do registro de empreendimentos (`Development.plan.src`).
 *
 * Quadras são identificadores textuais: numéricas ("7") ou por letra ("A"), como na planta.
 */

export type Pt = [number, number]

export interface Lot {
  id: string
  q: string
  n: number
  area: number
  /** testada × profundidade do retângulo mínimo (m) */
  w: number
  d: number
  /** true = contorno traçado da planta; false = divisa estimada (linhas interrompidas no CAD) */
  traced: boolean
  pts: Pt[]
  path: string
  cx: number
  cy: number
}

export interface LotMap {
  meta: { name: string; source: string; width: number; height: number; note: string }
  quadras: { q: string; x: number; y: number }[]
  streets: { t: string; x: number; y: number; a: number }[]
  lots: Lot[]
  byId: Map<string, Lot>
}

type Raw = {
  meta: LotMap['meta']
  quadras: [number | string, number, number][]
  streets: [string, number, number, number][]
  lots: [number | string, number, number, number, number, 0 | 1, number[]][]
}

export { lotId, normQuadra }

/**
 * Interpreta a busca do usuário: "12 5", "Q12 L5", "quadra A lote 3", "A-03", "B".
 * Retorna a quadra (e o lote, se informado) ou null.
 */
export function parseLotQuery(text: string): { q: string; n?: number } | null {
  const t = text.toUpperCase().replace(/QUADRA|QD\.?|LOTES?|LT\.?/g, ' ')
  const tokens = t.match(/[A-Z]+\d*|\d+/g) ?? []
  const parts = tokens.flatMap((tk) => {
    // "Q12" / "L5" (prefixos curtos) ou "A12" (quadra colada ao lote)
    const m = tk.match(/^([A-Z]+)(\d+)$/)
    if (!m) return [tk]
    return m[1] === 'Q' || m[1] === 'L' ? [m[2]] : [m[1], m[2]]
  })
  if (!parts.length) return null
  const [q, n] = parts
  if (/^[A-Z]{2,}$/.test(q)) return null
  const lot = n !== undefined && /^\d+$/.test(n) ? Number(n) : undefined
  return { q: normQuadra(q), ...(lot !== undefined ? { n: lot } : {}) }
}

/** cache por planta: cada loteamento tem o seu arquivo (Development.plan.src) */
const cache = new Map<string, Promise<LotMap>>()

export function loadLotMap(src: string): Promise<LotMap> {
  const hit = cache.get(src)
  if (hit) return hit
  const pending = fetch(src)
    .then((r) => {
      if (!r.ok) throw new Error(`planta indisponível (${r.status})`)
      return r.json() as Promise<Raw>
    })
    .then((raw) => {
      const lots = raw.lots.map(([q, n, area, w, d, traced, flat]) => {
        const pts: Pt[] = []
        for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]])
        const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length
        const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length
        return {
          id: lotId(q, n), q: normQuadra(q), n, area, w, d, traced: traced === 1, pts, cx, cy,
          path: `M${pts.map((p) => p.join(' ')).join('L')}Z`,
        }
      })
      return {
        meta: raw.meta,
        quadras: raw.quadras.map(([q, x, y]) => ({ q: normQuadra(q), x, y })),
        streets: raw.streets.map(([t, x, y, a]) => ({ t, x, y, a })),
        lots,
        byId: new Map(lots.map((l) => [l.id, l])),
      }
    })
    .catch((e) => {
      cache.delete(src) // permite nova tentativa após falha de rede
      throw e
    })
  cache.set(src, pending)
  return pending
}

/* ---------------- geometria ---------------- */

function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const L = dx * dx + dy * dy || 1
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

/** Lotes confrontantes: compartilham uma divisa (não apenas um vértice). */
export function adjacent(a: Lot, b: Lot) {
  if (Math.hypot(a.cx - b.cx, a.cy - b.cy) > 40) return false
  const near = (P: Lot, Q: Lot) =>
    P.pts.filter((p) => Q.pts.some((_, i) => segDist(p, Q.pts[i], Q.pts[(i + 1) % Q.pts.length]) < 1))
  // pontos de contato das duas plantas; divisa = contato com extensão (> MIN_SHARED m),
  // não um único vértice comum (lotes em diagonal)
  const touch = [...near(a, b), ...near(b, a)]
  return touch.some((p, i) => touch.slice(i + 1).some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > MIN_SHARED))
}

/** extensão mínima (m) de divisa comum para dois lotes serem confrontantes */
const MIN_SHARED = 2

export function connected(lots: Lot[]) {
  if (lots.length <= 1) return true
  const seen = new Set([lots[0].id])
  const stack = [lots[0]]
  while (stack.length) {
    const cur = stack.pop()!
    lots.forEach((l) => {
      if (!seen.has(l.id) && adjacent(cur, l)) {
        seen.add(l.id)
        stack.push(l)
      }
    })
  }
  return seen.size === lots.length
}

/** Eixos do lote: u = direção da testada (lado curto), v = profundidade. */
function axes(l: Lot): { u: Pt; v: Pt } {
  // maior lado do polígono define a profundidade
  let best = { len: 0, dir: [1, 0] as Pt }
  l.pts.forEach((p, i) => {
    const q = l.pts[(i + 1) % l.pts.length]
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (len > best.len) best = { len, dir: [(q[0] - p[0]) / len, (q[1] - p[1]) / len] }
  })
  const v = best.dir
  return { u: [-v[1], v[0]], v }
}

/** Dimensões do conjunto de lotes nos eixos do primeiro lote (testada × profundidade). */
export function combine(lots: Lot[]) {
  const { u, v } = axes(lots[0])
  const all = lots.flatMap((l) => l.pts)
  const pu = all.map((p) => p[0] * u[0] + p[1] * u[1])
  const pv = all.map((p) => p[0] * v[0] + p[1] * v[1])
  const w = Math.max(...pu) - Math.min(...pu)
  const d = Math.max(...pv) - Math.min(...pv)
  return {
    w: Math.round(w * 10) / 10,
    d: Math.round(d * 10) / 10,
    area: Math.round(lots.reduce((a, l) => a + l.area, 0)),
  }
}

/**
 * Contorno real da composição no sistema local do terreno (ver `siteGeo.toLocal`): a frente é a ponta
 * do eixo de profundidade voltada para fora da quadra (os lotes de uma quadra dão as costas uns aos
 * outros e a frente para a rua que a contorna).
 */
export function localParts(map: LotMap, lots: Lot[]): [number, number][][] {
  const { v } = axes(lots[0])
  const sameQ = map.lots.filter((l) => l.q === lots[0].q)
  const qc: Pt = [sameQ.reduce((a, l) => a + l.cx, 0) / sameQ.length, sameQ.reduce((a, l) => a + l.cy, 0) / sameQ.length]
  const cx = lots.reduce((a, l) => a + l.cx, 0) / lots.length
  const cy = lots.reduce((a, l) => a + l.cy, 0) / lots.length
  let dot = (cx - qc[0]) * v[0] + (cy - qc[1]) * v[1]
  // quadra de uma fileira só (centro da quadra sobre o lote): usa a posição do rótulo da quadra na planta
  if (Math.abs(dot) < 1) {
    const lbl = map.quadras.find((q) => q.q === lots[0].q)
    if (lbl) dot = (cx - lbl.x) * v[0] + (cy - lbl.y) * v[1]
  }
  const front: Pt = dot >= 0 ? v : [-v[0], -v[1]]
  return toLocal(lots.map((l) => l.pts), front)
}

export function lotsLabel(q: string, ns: number[]) {
  const s = [...ns].sort((a, b) => a - b).map((n) => String(n).padStart(2, '0'))
  return `Quadra ${q} · ${s.length > 1 ? 'Lotes' : 'Lote'} ${s.join(', ')}`
}
