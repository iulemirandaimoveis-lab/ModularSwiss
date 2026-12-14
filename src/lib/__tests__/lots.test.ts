import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEVELOPMENTS } from '../../data/developments'
import { adjacent, combine, connected, lotId, lotsLabel, type Lot, type Pt } from '../lots'

/** lote retangular sintético (metros) */
function rect(q: number, n: number, x: number, y: number, w = 10, d = 20): Lot {
  const pts: Pt[] = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]
  return { id: lotId(q, n), q, n, area: w * d, w, d, traced: true, pts, path: '', cx: x + w / 2, cy: y + d / 2 }
}

const a = rect(1, 1, 0, 0)
const b = rect(1, 2, 10, 0) // divisa com a
const c = rect(1, 3, 20, 0) // divisa com b
const far = rect(1, 9, 200, 0)
const corner = rect(1, 4, 10, 20) // só toca a num vértice

describe('geometria de lotes', () => {
  it('lotes que dividem uma divisa são confrontantes', () => {
    expect(adjacent(a, b)).toBe(true)
    expect(adjacent(b, c)).toBe(true)
  })
  it('tocar apenas um vértice não conta como confrontante', () => {
    expect(adjacent(a, corner)).toBe(false)
  })
  it('lotes distantes não são confrontantes', () => {
    expect(adjacent(a, far)).toBe(false)
  })
  it('conjunto conectado exige cadeia de divisas', () => {
    expect(connected([a, b, c])).toBe(true)
    expect(connected([a, c])).toBe(false)
    expect(connected([a])).toBe(true)
  })
  it('combina testada, profundidade e área', () => {
    expect(combine([a, b])).toEqual({ w: 20, d: 20, area: 400 })
  })
  it('rótulo ordena e formata os lotes', () => {
    expect(lotsLabel(27, [5, 4])).toBe('Quadra 27 · Lotes 04, 05')
    expect(lotsLabel(3, [1])).toBe('Quadra 3 · Lote 01')
  })
})

describe('integridade dos empreendimentos', () => {
  it.each(DEVELOPMENTS.map((d) => [d.slug, d] as const))('%s: slug, tipologias e planta válidos', (_, d) => {
    expect(d.slug).toMatch(/^[a-z0-9-]+$/)
    expect(new Set(d.typologies.map((t) => t.id)).size).toBe(d.typologies.length)
    if (!d.plan) return
    const raw = JSON.parse(readFileSync(resolve('public', d.plan.src.replace(/^\//, '')), 'utf8'))
    expect(raw.meta.units).toBe('m')
    expect(raw.lots.length).toBeGreaterThan(0)
    const ids = raw.lots.map(([q, n]: [number, number]) => lotId(q, n))
    expect(new Set(ids).size).toBe(ids.length)
  })
})
