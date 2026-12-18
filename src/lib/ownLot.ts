import { LOT_SETBACKS } from '../data/content'
import type { OwnLot, SelectedLot, Slope } from './configurator'

/**
 * Terreno próprio do cliente: das quatro divisas informadas ao terreno que o motor de implantação usa.
 *
 * Quatro lados não definem um quadrilátero sozinhos; o estudo assume a lateral esquerda em esquadro
 * com a frente (caso mais comum em loteamentos urbanos) e fecha a figura com os outros dois lados.
 * A área da matrícula, quando informada, prevalece sobre a estimada. O motor implanta a casa no
 * retângulo útil (menor frente/fundos × menor lateral), o que é conservador para terrenos irregulares.
 */

/** valor de `SelectedLot.dev` para o terreno do próprio cliente, fora dos empreendimentos */
export const OWN_LOT = 'proprio'

export const SIDE_LIMITS = { min: 5, max: 500 } as const

export type Pt = [number, number]

export interface OwnLotShape {
  /** vértices em metros: frente-esquerda, frente-direita, fundos-direita, fundos-esquerda (y cresce para os fundos) */
  pts: Pt[]
  /** área estimada pelas medidas (m²) */
  area: number
  /** as quatro medidas fecham uma figura com a lateral esquerda em esquadro */
  closes: boolean
  /** frente ≠ fundos ou laterais diferentes (> 0,5 m) */
  irregular: boolean
}

export function shapeOf(o: Pick<OwnLot, 'front' | 'back' | 'left' | 'right'>): OwnLotShape {
  const { front: f, back: b, left: l, right: r } = o
  const A: Pt = [0, 0]
  const B: Pt = [f, 0]
  const D: Pt = [0, l]
  // C: a |r| de B e a |b| de D (interseção de circunferências); escolhe o ponto nos fundos
  const dx = D[0] - B[0]
  const dy = D[1] - B[1]
  const dist = Math.hypot(dx, dy)
  let C: Pt
  let closes = dist <= r + b && dist >= Math.abs(r - b) && dist > 0
  if (closes) {
    const a = (r * r - b * b + dist * dist) / (2 * dist)
    const h = Math.sqrt(Math.max(0, r * r - a * a))
    const mx = B[0] + (a * dx) / dist
    const my = B[1] + (a * dy) / dist
    const c1: Pt = [mx + (h * dy) / dist, my - (h * dx) / dist]
    const c2: Pt = [mx - (h * dy) / dist, my + (h * dx) / dist]
    C = c1[1] >= c2[1] ? c1 : c2
    // figura degenerada (fundos "atrás" da frente): trata como medidas que não fecham
    if (C[1] <= 0) closes = false
  }
  if (!closes) C = [b, r] // aproximação: trapézio com fundos paralelos à frente
  const pts: Pt[] = [A, B, C!, D]
  const area = Math.abs(pts.reduce((s, p, i) => {
    const q = pts[(i + 1) % pts.length]
    return s + p[0] * q[1] - q[0] * p[1]
  }, 0)) / 2
  const irregular = Math.abs(f - b) > 0.5 || Math.abs(l - r) > 0.5
  return { pts, area: Math.round(area), closes, irregular }
}

/** Retângulo útil usado pelo motor: menor frente/fundos × menor lateral; esquina perde o recuo da 2ª frente */
export function usableRect(o: OwnLot) {
  const secondFront = o.corner ? LOT_SETBACKS.front - LOT_SETBACKS.side : 0
  const w = Math.max(0, Math.min(o.front, o.back) - secondFront)
  const d = Math.min(o.left, o.right)
  return { w: round1(w), d: round1(d) }
}

export function toSelectedLot(o: OwnLot): SelectedLot {
  const { w, d } = usableRect(o)
  const area = o.deedArea ?? shapeOf(o).area
  return { dev: OWN_LOT, q: '', ns: [], w, d, area: Math.round(area), own: o }
}

/* ---------------- formulário ---------------- */

export interface OwnLotDraft {
  front: string
  back: string
  left: string
  right: string
  deedArea: string
  corner: boolean
  slope: Slope
  city: string
  address: string
  registry: string
  office: string
}

export const EMPTY_DRAFT: OwnLotDraft = {
  front: '', back: '', left: '', right: '', deedArea: '', corner: false, slope: 'plano', city: '', address: '', registry: '', office: '',
}

export const draftOf = (o: OwnLot): OwnLotDraft => ({
  front: fmt(o.front), back: fmt(o.back), left: fmt(o.left), right: fmt(o.right), deedArea: o.deedArea ? fmt(o.deedArea) : '',
  corner: o.corner, slope: o.slope, city: o.city, address: o.address ?? '', registry: o.registry ?? '', office: o.office ?? '',
})

/** "12,5", "12.5" → 12.5; "1.200" e "1.200,5" (milhar) → 1200 e 1200.5; vazio ou inválido → NaN */
export function num(s: string) {
  const t = s.trim().replace(/\s|m²|m2|m$/gi, '')
  if (!t) return NaN
  if (t.includes(',')) return Number(t.replace(/\./g, '').replace(',', '.'))
  return Number(/^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t)
}
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: false })
const round1 = (n: number) => Math.round(n * 10) / 10
const clean = (s: string, max: number) => s.replace(/\s+/g, ' ').trim().slice(0, max)

export type DraftErrors = Partial<Record<keyof OwnLotDraft, string>>

/** Valida o rascunho; devolve o terreno pronto para o motor ou os erros por campo */
export function parseDraft(d: OwnLotDraft): { lot: OwnLot } | { errors: DraftErrors } {
  const errors: DraftErrors = {}
  const side = (k: 'front' | 'back' | 'left' | 'right', name: string) => {
    const v = num(d[k])
    if (!Number.isFinite(v)) errors[k] = `Informe ${name} em metros`
    else if (v < SIDE_LIMITS.min || v > SIDE_LIMITS.max) errors[k] = `Entre ${SIDE_LIMITS.min} e ${SIDE_LIMITS.max} m`
    return v
  }
  const front = side('front', 'a frente')
  const back = side('back', 'os fundos')
  const left = side('left', 'a lateral esquerda')
  const right = side('right', 'a lateral direita')
  let deedArea: number | undefined
  if (d.deedArea.trim()) {
    const v = num(d.deedArea)
    if (!Number.isFinite(v) || v < 25 || v > 250_000) errors.deedArea = 'Área entre 25 e 250.000 m²'
    else deedArea = v
  }
  const city = clean(d.city, 80)
  if (city.length < 3) errors.city = 'Informe a cidade e o estado'
  if (d.registry.trim() && !/^[\d./\-\sA-Za-z]{1,24}$/.test(d.registry.trim())) errors.registry = 'Use só números, pontos ou traços'
  if (Object.keys(errors).length) return { errors }
  const lot: OwnLot = {
    front, back, left, right, corner: d.corner, slope: d.slope, city,
    ...(deedArea ? { deedArea } : {}),
    ...(clean(d.address, 120) ? { address: clean(d.address, 120) } : {}),
    ...(clean(d.registry, 24) ? { registry: clean(d.registry, 24) } : {}),
    ...(clean(d.office, 80) ? { office: clean(d.office, 80) } : {}),
  }
  return { lot }
}
