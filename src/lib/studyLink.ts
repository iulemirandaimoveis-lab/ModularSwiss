import { FINISHES, GARAGE_MAX, MODULE_TYPES, type ModuleKind } from '../data/content'
import { getDevelopment } from '../data/developments'
import type { ConfigState, OwnLot, SelectedLot, Slope } from './configurator'
import { OWN_LOT, toSelectedLot } from './ownLot'

/**
 * Link do estudo (?estudo=): o projeto sob medida inteiro — terreno, módulos, acabamento e
 * implantação — num parâmetro compacto. É o que vai na mensagem do WhatsApp e no PDF: quem abre
 * o link vê exatamente o mesmo estudo no 3D. Na leitura, todo campo é validado (nunca confia na URL).
 *
 * Só tipos são importados de ./configurator (sem ciclo em tempo de execução).
 */

const KINDS: ModuleKind[] = ['core', 'living', 'suite', 'studio', 'deck']
const SLOPES: Slope[] = ['plano', 'aclive', 'declive']
const STATUSES = ['disponivel', 'reservado', 'vendido', 'bloqueado'] as const
export const STUDY_PARAM = 'estudo'
const VERSION = 1

type Packed = [number, number[], string, number, number, 0 | 1, 0 | 1, unknown[] | null]

function packLot(l: SelectedLot): unknown[] {
  if (l.own) {
    const o = l.own
    return ['p', o.front, o.back, o.left, o.right, o.deedArea ?? 0, o.corner ? 1 : 0, o.slope, o.city, o.address ?? '', o.registry ?? '', o.office ?? '']
  }
  return ['d', l.dev, l.q, l.ns, l.w, l.d, l.area, l.status ?? '', l.price ?? 0]
}

export function encodeStudy(s: ConfigState): string {
  const data: Packed = [
    VERSION, KINDS.map((k) => s.counts[k]), s.finish, s.floors, s.garage, s.pool ? 1 : 0, s.solar ? 1 : 0, s.lot ? packLot(s.lot) : null,
  ]
  return btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** URL pública que reabre o estudo no configurador por lote */
export function studyUrl(s: ConfigState, base = window.location.href) {
  const url = new URL(base)
  url.search = ''
  url.searchParams.set('modo', 'lote')
  if (s.lot) url.searchParams.set('planta', s.lot.own ? OWN_LOT : s.lot.dev)
  url.searchParams.set(STUDY_PARAM, encodeStudy(s))
  url.hash = 'palco-3d'
  return url.toString()
}

/* ---------------- leitura validada ---------------- */

const isNum = (x: unknown, min: number, max: number): x is number => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max
const str = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[<>]/g, '').slice(0, max) : '')

function unpackLot(v: unknown): SelectedLot | null {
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
    const [, dev, q, ns, w, d, area, status, price] = v
    if (typeof dev !== 'string' || !getDevelopment(dev)?.plan) return null
    if (typeof q !== 'string' || !/^[0-9A-Za-z]{1,4}$/.test(q)) return null
    if (!Array.isArray(ns) || !ns.length || ns.length > 4 || !ns.every((n) => Number.isInteger(n) && n > 0 && n < 1000)) return null
    if (!isNum(w, 3, 200) || !isNum(d, 3, 200) || !isNum(area, 25, 40_000)) return null
    return {
      dev, q, ns: ns as number[], w, d, area,
      ...(STATUSES.includes(status as (typeof STATUSES)[number]) ? { status: status as SelectedLot['status'] } : {}),
      ...(isNum(price, 1, 100_000_000) ? { price } : {}),
    }
  }
  return null
}

export function decodeStudy(raw: string): ConfigState | null {
  try {
    const json = decodeURIComponent(escape(atob(raw.replace(/-/g, '+').replace(/_/g, '/'))))
    const v = JSON.parse(json) as unknown[]
    if (!Array.isArray(v) || v[0] !== VERSION) return null
    const [, counts, finish, floors, garage, pool, solar, lot] = v
    if (!Array.isArray(counts) || counts.length !== KINDS.length) return null
    const c = {} as Record<ModuleKind, number>
    for (let i = 0; i < KINDS.length; i++) {
      const t = MODULE_TYPES.find((m) => m.kind === KINDS[i])!
      if (!Number.isInteger(counts[i]) || counts[i] < t.min || counts[i] > t.max) return null
      c[KINDS[i]] = counts[i]
    }
    if (!FINISHES.some((f) => f.id === finish)) return null
    if (floors !== 1 && floors !== 2) return null
    if (!Number.isInteger(garage) || (garage as number) < 0 || (garage as number) > GARAGE_MAX) return null
    const L = lot === null ? null : unpackLot(lot)
    if (lot !== null && !L) return null
    return {
      counts: c,
      finish: finish as ConfigState['finish'],
      // sem suíte/studio não há pavimento superior
      floors: c.suite + c.studio === 0 ? 1 : floors,
      garage: garage as number,
      pool: pool === 1,
      solar: solar === 1,
      lot: L,
    }
  } catch {
    return null
  }
}

/** estudo informado na URL ao abrir o site (lido uma vez) */
let fromUrl: ConfigState | null | undefined
export function readStudy(): ConfigState | null {
  if (fromUrl !== undefined) return fromUrl
  if (typeof window === 'undefined') return (fromUrl = null)
  const raw = new URLSearchParams(window.location.search).get(STUDY_PARAM)
  return (fromUrl = raw ? decodeStudy(raw) : null)
}
