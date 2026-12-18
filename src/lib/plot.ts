import { FOCUS_DEVELOPMENT, getDevelopment } from '../data/developments'
import type { LotStatus } from './inventory'
import { OWN_LOT, toSelectedLot } from './ownLot'

/**
 * Terreno do estudo: o mesmo tipo para o lote real escolhido na planta de um empreendimento
 * e para o terreno próprio do cliente. É a única fonte de medidas para o motor 3D, a ficha e o PDF.
 */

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
  /** empreendimento (slug do registro) ou OWN_LOT ('proprio') */
  dev: string
  /** quadra como na planta: "7" ou "A" */
  q: string
  ns: number[]
  /** testada × profundidade (m); no terreno próprio, o retângulo útil das divisas */
  w: number
  d: number
  area: number
  /** situação comercial na planilha (instantâneo no momento da escolha) */
  status?: LotStatus
  /** preço de tabela somado dos lotes (R$), quando informado na planilha */
  price?: number
  own?: OwnLot
  /**
   * contorno real de cada lote da composição no sistema local do terreno (metros; x para a direita
   * de quem olha da rua, z em direção à rua), extraído da planta; ausente em links antigos
   */
  parts?: [number, number][][]
}

/** "Bougainvillea, Quadra 27, lote 05" ou "Terreno próprio em Garanhuns, PE" */
export function lotLabel(lot: SelectedLot) {
  if (lot.own) return `Terreno próprio em ${lot.own.city}`
  const name = (getDevelopment(lot.dev) ?? FOCUS_DEVELOPMENT).name
  return `${name}, ${lotShort(lot)}`
}

/** "Quadra 27, lotes 05 e 06" ou "Terreno próprio" */
export function lotShort(lot: SelectedLot) {
  if (lot.own) return 'Terreno próprio'
  const ns = [...lot.ns].sort((a, b) => a - b).map((n) => String(n).padStart(2, '0'))
  const list = ns.length > 1 ? `${ns.slice(0, -1).join(', ')} e ${ns[ns.length - 1]}` : ns[0]
  return `Quadra ${lot.q}, ${ns.length > 1 ? 'lotes' : 'lote'} ${list}`
}

/* ---------------- empacotamento para links (validado na leitura) ---------------- */

const SLOPES: Slope[] = ['plano', 'aclive', 'declive']
const STATUSES: LotStatus[] = ['disponivel', 'reservado', 'vendido', 'bloqueado']

export function packLot(l: SelectedLot): unknown[] {
  if (l.own) {
    const o = l.own
    return ['p', o.front, o.back, o.left, o.right, o.deedArea ?? 0, o.corner ? 1 : 0, o.slope, o.city, o.address ?? '', o.registry ?? '', o.office ?? '']
  }
  return ['d', l.dev, l.q, l.ns, l.w, l.d, l.area, l.status ?? '', l.price ?? 0, l.parts ?? 0]
}

/** contornos vindos de um link: no máximo 4 lotes de até 24 vértices, dentro de ±150 m */
function readParts(v: unknown, n: number): [number, number][][] | null {
  if (!Array.isArray(v) || v.length !== n) return null
  const out: [number, number][][] = []
  for (const poly of v) {
    if (!Array.isArray(poly) || poly.length < 3 || poly.length > 24) return null
    const pts: [number, number][] = []
    for (const p of poly) {
      if (!Array.isArray(p) || p.length !== 2 || !isNum(p[0], -150, 150) || !isNum(p[1], -150, 150)) return null
      pts.push([p[0], p[1]])
    }
    out.push(pts)
  }
  return out
}

const isNum = (x: unknown, min: number, max: number): x is number => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max
const str = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[<>]/g, '').slice(0, max) : '')

/** lê um terreno empacotado; nunca confia no conteúdo (devolve null se algo não confere) */
export function unpackLot(v: unknown): SelectedLot | null {
  if (!Array.isArray(v)) return null
  if (v[0] === 'p') {
    const [, front, back, left, right, deed, corner, slope, city, address, registry, office] = v
    if (![front, back, left, right].every((x) => isNum(x, 5, 500))) return null
    const c = str(city, 80)
    if (c.length < 3 || !SLOPES.includes(slope as Slope)) return null
    const own: OwnLot = {
      front: front as number, back: back as number, left: left as number, right: right as number,
      corner: corner === 1, slope: slope as Slope, city: c,
      ...(isNum(deed, 25, 250_000) ? { deedArea: deed } : {}),
      ...(str(address, 120) ? { address: str(address, 120) } : {}),
      ...(str(registry, 24) ? { registry: str(registry, 24) } : {}),
      ...(str(office, 80) ? { office: str(office, 80) } : {}),
    }
    return toSelectedLot(own)
  }
  if (v[0] === 'd') {
    const [, dev, q, ns, w, d, area, status, price, parts] = v
    if (typeof dev !== 'string' || dev === OWN_LOT || !getDevelopment(dev)?.plan) return null
    if (typeof q !== 'string' || !/^[0-9A-Za-z]{1,4}$/.test(q)) return null
    if (!Array.isArray(ns) || !ns.length || ns.length > 4 || !ns.every((n) => Number.isInteger(n) && n > 0 && n < 1000)) return null
    if (!isNum(w, 3, 200) || !isNum(d, 3, 200) || !isNum(area, 25, 40_000)) return null
    return {
      dev, q, ns: ns as number[], w, d, area,
      ...(STATUSES.includes(status as LotStatus) ? { status: status as LotStatus } : {}),
      ...(isNum(price, 1, 100_000_000) ? { price } : {}),
      ...(readParts(parts, ns.length) ? { parts: readParts(parts, ns.length)! } : {}),
    }
  }
  return null
}
