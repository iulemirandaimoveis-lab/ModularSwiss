import { LOT_SETBACKS } from '../data/content'
import { shapeOf } from './ownLot'
import type { SelectedLot } from './plot'

/**
 * Geometria real do terreno para o 3D, a ficha e o PDF.
 *
 * Sistema local (metros): x cresce para a DIREITA de quem está na rua olhando o lote; z cresce em
 * direção à RUA (a frente do lote fica no z máximo). É o mesmo sistema da cena 3D (a fachada da casa
 * olha para +z), então o polígono do lote entra na cena sem espelhar nem distorcer.
 */

export type P = [number, number]

export type EdgeKind = 'frente' | 'fundos' | 'lateral'

export interface SiteEdge {
  a: P
  b: P
  len: number
  kind: EdgeKind
}

export interface SiteShape {
  /** contorno de cada lote (1 a 4 na planta; 1 no terreno próprio), centrado no retângulo envolvente */
  parts: P[][]
  /** contorno externo do terreno (anti-horário em x,z), sem vértices colineares */
  hull: P[]
  edges: SiteEdge[]
  /** retângulo envolvente (m) */
  w: number
  d: number
  /** true = polígono da planta ou das medidas informadas; false = lote-padrão retangular */
  exact: boolean
}

/** recuos de estudo aplicados na implantação, do mais restritivo ao limite do lote */
export type ImplantLevel = 'recuos' | 'divisa' | 'lote' | 'excede'

export const IMPLANT_TEXT: Record<ImplantLevel, string> = {
  recuos: `Implantação dentro dos recuos de estudo (frente ${LOT_SETBACKS.front} m, fundos ${LOT_SETBACKS.back} m, laterais ${fmtM(LOT_SETBACKS.side)} m)`,
  divisa: `Afastamentos laterais menores que o recuo de estudo de ${fmtM(LOT_SETBACKS.side)} m (frente ${LOT_SETBACKS.front} m e fundos ${LOT_SETBACKS.back} m mantidos): validar no regulamento`,
  lote: 'A casa só cabe sem os recuos de estudo: a implantação depende de aprovação no regulamento',
  excede: 'A composição ultrapassa as divisas do terreno: o estudo técnico ajusta o projeto ou soma lotes',
}

function fmtM(n: number) {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}

const r1 = (n: number) => Math.round(n * 10) / 10

/* ---------------- forma do terreno ---------------- */

/**
 * Converte polígonos da planta (metros, y para baixo, como no SVG) para o sistema local.
 * `front` é o vetor unitário, no plano da planta, do centro do lote para a rua.
 */
export function toLocal(polys: P[][], front: P): P[][] {
  const [fx, fy] = front
  // planta (x, y↓) = cena vista de cima (X, Z): rotação que leva `front` a +z, sem espelhar
  const rot = (p: P): P => [fy * p[0] - fx * p[1], fx * p[0] + fy * p[1]]
  const out = polys.map((poly) => poly.map(rot))
  return center(out)
}

function center(polys: P[][]): P[][] {
  const all = polys.flat()
  const cx = (Math.min(...all.map((p) => p[0])) + Math.max(...all.map((p) => p[0]))) / 2
  const cz = (Math.min(...all.map((p) => p[1])) + Math.max(...all.map((p) => p[1]))) / 2
  return polys.map((poly) => poly.map((p): P => [r1(p[0] - cx), r1(p[1] - cz)]))
}

const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

/** fecho convexo (monotone chain), anti-horário em (x, z) */
export function hullOf(pts: P[]): P[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (s.length < 3) return s
  const lower: P[] = []
  for (const p of s) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop()
    lower.push(p)
  }
  const upper: P[] = []
  for (const p of [...s].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop()
    upper.push(p)
  }
  const h = [...lower.slice(0, -1), ...upper.slice(0, -1)]
  // remove vértices quase colineares (divisas do CAD quebradas em trechos): < 3° de deflexão
  return h.filter((p, i) => {
    const a = h[(i - 1 + h.length) % h.length]
    const b = h[(i + 1) % h.length]
    const u = [p[0] - a[0], p[1] - a[1]]
    const v = [b[0] - p[0], b[1] - p[1]]
    const sin = (u[0] * v[1] - u[1] * v[0]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1)
    return Math.abs(sin) > 0.05
  })
}

function edgesOf(hull: P[]): SiteEdge[] {
  return hull.map((a, i) => {
    const b = hull[(i + 1) % hull.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    // normal externa de um polígono anti-horário: (dy, -dx)
    const nz = -(b[0] - a[0]) / (len || 1)
    const kind: EdgeKind = nz > 0.6 ? 'frente' : nz < -0.6 ? 'fundos' : 'lateral'
    return { a, b, len: r1(len), kind }
  })
}

function rect(x0: number, z0: number, x1: number, z1: number): P[] {
  return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
}

/**
 * Forma do terreno do estudo: polígono da planta (lote real), quadrilátero das quatro divisas
 * (terreno próprio) ou retângulos do lote-padrão do empreendimento.
 */
export function siteShape(site: SelectedLot | null, fallback: { w: number; d: number; units: { w: number }[] }): SiteShape {
  let parts: P[][]
  let exact = true
  if (site?.own) {
    // ownLot: A frente-esquerda (0,0), B frente-direita, C fundos-direita, D fundos-esquerda; y cresce para os fundos
    parts = center([shapeOf(site.own).pts.map(([x, y]): P => [x, -y])])
  } else if (site?.parts?.length) {
    parts = center(site.parts)
  } else {
    exact = false
    const d = fallback.d
    let x = -fallback.w / 2
    parts = fallback.units.map((u) => {
      const p = rect(r1(x), -d / 2, r1(x + u.w), d / 2)
      x += u.w
      return p
    })
    if (!parts.length) parts = [rect(-fallback.w / 2, -d / 2, fallback.w / 2, d / 2)]
  }
  const hull = hullOf(parts.flat())
  const xs = hull.map((p) => p[0])
  const zs = hull.map((p) => p[1])
  return { parts, hull, edges: edgesOf(hull), w: r1(Math.max(...xs) - Math.min(...xs)), d: r1(Math.max(...zs) - Math.min(...zs)), exact }
}

/* ---------------- faixa edificável ---------------- */

/** recua cada divisa do polígono convexo para dentro conforme o tipo (frente, fundos, lateral) */
export function inset(hull: P[], edges: SiteEdge[], by: Record<EdgeKind, number>): P[] | null {
  const n = hull.length
  const lines = edges.map((e) => {
    const dx = e.b[0] - e.a[0]
    const dz = e.b[1] - e.a[1]
    const L = Math.hypot(dx, dz) || 1
    const nx = -dz / L // normal interna (anti-horário)
    const nz = dx / L
    const s = by[e.kind]
    return { p: [e.a[0] + nx * s, e.a[1] + nz * s] as P, d: [dx / L, dz / L] as P }
  })
  const out: P[] = []
  for (let i = 0; i < n; i++) {
    const l1 = lines[(i - 1 + n) % n]
    const l2 = lines[i]
    const den = l1.d[0] * l2.d[1] - l1.d[1] * l2.d[0]
    if (Math.abs(den) < 1e-6) {
      out.push(l2.p)
      continue
    }
    const t = ((l2.p[0] - l1.p[0]) * l2.d[1] - (l2.p[1] - l1.p[1]) * l2.d[0]) / den
    out.push([l1.p[0] + l1.d[0] * t, l1.p[1] + l1.d[1] * t])
  }
  // recuo maior que o terreno: arestas invertem de sentido
  for (let i = 0; i < n; i++) {
    const a = out[i]
    const b = out[(i + 1) % n]
    if ((b[0] - a[0]) * lines[i].d[0] + (b[1] - a[1]) * lines[i].d[1] <= 0.05) return null
  }
  return out
}

/**
 * retângulo [x0,z0,x1,z1] dentro do polígono convexo anti-horário, com folga de `tol` metros: as
 * plantas têm precisão de ±3% e os projetos são desenhados para a testada nominal (10 m, 20 m)
 */
const TOL = 0.3
function rectInside(poly: P[], r: [number, number, number, number]) {
  const corners: P[] = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]
  return poly.every((a, i) => {
    const b = poly[(i + 1) % poly.length]
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return corners.every((c) => cross(a, b, c) / L >= -TOL)
  })
}

export interface Box {
  x0: number
  z0: number
  x1: number
  z1: number
}

export interface Implant {
  /** onde a origem da casa (espaço da cena) cai no sistema local do terreno */
  at: P
  level: ImplantLevel
  /** deck e piscina cabem como no catálogo; false = o lazer foi adaptado ao terreno */
  yardFits: boolean
  /** faixa edificável usada (recuos aplicados), quando existe */
  build: P[] | null
  /** faixa edificável com os recuos completos de estudo, para desenhar no 3D */
  guide: P[] | null
}

/**
 * Implanta a composição no terreno: a casa (`body`) precisa caber na faixa edificável; deck e piscina
 * (`yard`) podem ocupar os recuos, mas nunca passar das divisas. Tenta primeiro os recuos completos,
 * depois sem recuo lateral (casa na divisa, comum em lotes de 10 m) e, por fim, só o limite do lote.
 * Entre as posições válidas, fica a mais próxima do centro do terreno, com a frente voltada para a rua.
 */
export function implant(shape: SiteShape, body: Box, yard: Box): Implant {
  const { front, back, side } = LOT_SETBACKS
  const guide = inset(shape.hull, shape.edges, { frente: front, fundos: back, lateral: side })
  const tries: [ImplantLevel, P[] | null][] = [
    ['recuos', guide],
    ['divisa', inset(shape.hull, shape.edges, { frente: front, fundos: back, lateral: 0 })],
    ['lote', shape.hull],
  ]
  const all: Box = { x0: Math.min(body.x0, yard.x0), z0: Math.min(body.z0, yard.z0), x1: Math.max(body.x1, yard.x1), z1: Math.max(body.z1, yard.z1) }
  const xs = shape.hull.map((p) => p[0])
  const zs = shape.hull.map((p) => p[1])
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2
  // passo de 25 cm; terrenos grandes usam passo proporcional (no máximo ~100 anéis) para seguir instantâneo
  const span = Math.max(shape.w, shape.d)
  const step = Math.max(0.25, span / 100)
  const nSteps = Math.ceil(span / step)
  // lotes somados em L (união não convexa): além do contorno envolvente, cada ponto da pegada precisa
  // estar dentro de algum lote real
  const concave = shape.parts.length > 1 && shape.parts.reduce((a, p) => a + polyArea(p), 0) < polyArea(shape.hull) * 0.98
  const inUnion = (b: Box) => !concave || samples(b).every((pt) => shape.parts.some((poly) => pointIn(poly, pt)))
  const inBody = (poly: P[], ox: number, oz: number) => {
    const b = { x0: body.x0 + ox, z0: body.z0 + oz, x1: body.x1 + ox, z1: body.z1 + oz }
    return rectInside(poly, [b.x0, b.z0, b.x1, b.z1]) && inUnion(b)
  }
  const inAll = (ox: number, oz: number) => {
    const b = { x0: all.x0 + ox, z0: all.z0 + oz, x1: all.x1 + ox, z1: all.z1 + oz }
    return rectInside(shape.hull, [b.x0, b.z0, b.x1, b.z1]) && inUnion(b)
  }
  // busca em anéis a partir da posição preferida: a primeira posição válida fixa um raio; anéis além
  // dele não podem ter posição mais próxima, então a busca para (exata e muito mais rápida)
  const search = (pref: P, ok: (ox: number, oz: number) => boolean): P | null => {
    let best: P | null = null
    let bestD = Infinity
    for (let r = 0; r <= nSteps && r * r < bestD; r++) {
      for (let i = -r; i <= r; i++) {
        for (let j = -r; j <= r; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue
          const dist = i * i + j * j
          if (dist >= bestD) continue
          const ox = pref[0] + i * step
          const oz = pref[1] + j * step
          if (!ok(ox, oz)) continue
          best = [ox, oz]
          bestD = dist
        }
      }
    }
    return best && [Math.round(best[0] * 100) / 100, Math.round(best[1] * 100) / 100]
  }
  const fitsBox = (poly: P[], b: Box) => {
    const px = poly.map((p) => p[0])
    const pz = poly.map((p) => p[1])
    return b.x1 - b.x0 <= Math.max(...px) - Math.min(...px) + 2 * TOL && b.z1 - b.z0 <= Math.max(...pz) - Math.min(...pz) + 2 * TOL
  }
  for (const [level, poly] of tries) {
    // poda: a casa não cabe nem no retângulo envolvente da faixa edificável
    if (!poly || !fitsBox(poly, body)) continue
    // 1º a composição inteira (casa, deck e piscina) centrada no terreno
    if (fitsBox(shape.hull, all)) {
      const at = search([cx - (all.x0 + all.x1) / 2, cz - (all.z0 + all.z1) / 2], (ox, oz) => inBody(poly, ox, oz) && inAll(ox, oz))
      if (at) return { at, level, yardFits: true, build: poly, guide }
    }
    // 2º só a casa, encostada no recuo de fundos: sobra o maior quintal possível na frente, onde deck e
    // piscina se adaptam (a casa é o que o regulamento controla; o lazer se ajusta ao terreno)
    const back0 = Math.min(...poly.map((p) => p[1]))
    const at = search([cx - (body.x0 + body.x1) / 2, back0 - body.z0], (ox, oz) => inBody(poly, ox, oz))
    if (at) return { at, level, yardFits: false, build: poly, guide }
  }
  return { at: [Math.round((cx - (body.x0 + body.x1) / 2) * 100) / 100, Math.round((cz - (body.z0 + body.z1) / 2) * 100) / 100], level: 'excede', yardFits: false, build: null, guide }
}

function polyArea(p: P[]) {
  return Math.abs(p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0)) / 2
}

/** pontos de amostra a cada ~0,5 m, recuados da borda pela folga das plantas */
function samples(b: Box): P[] {
  const out: P[] = []
  const x0 = b.x0 + TOL
  const x1 = b.x1 - TOL
  const z0 = b.z0 + TOL
  const z1 = b.z1 - TOL
  const nx = Math.max(1, Math.ceil((x1 - x0) / 0.5))
  const nz = Math.max(1, Math.ceil((z1 - z0) / 0.5))
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) out.push([x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz])
  return out
}

/** ponto no polígono (qualquer formato), contando a divisa como dentro */
function pointIn(poly: P[], [x, z]: P) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]
    const [xj, zj] = poly[j]
    const dx = xj - xi
    const dz = zj - zi
    const L2 = dx * dx + dz * dz || 1
    const t = Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / L2))
    if (Math.hypot(x - (xi + t * dx), z - (zi + t * dz)) <= 0.05) return true
    if (zi > z !== zj > z && x < (dx * (z - zi)) / dz + xi) inside = !inside
  }
  return inside
}

/** retângulo dentro do contorno (mesma folga da implantação) */
export function boxInside(poly: P[], b: Box) {
  return rectInside(poly, [b.x0, b.z0, b.x1, b.z1])
}
