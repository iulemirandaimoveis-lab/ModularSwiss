import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEVELOPMENTS } from '../../data/developments'
import { adjacent, combine, connected, lotId, lotsLabel, parseLotQuery, type Lot, type Pt } from '../lots'

/** lote retangular sintético (metros) */
function rect(q: string, n: number, x: number, y: number, w = 10, d = 20): Lot {
  const pts: Pt[] = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]
  return { id: lotId(q, n), q, n, area: w * d, w, d, traced: true, pts, path: '', cx: x + w / 2, cy: y + d / 2 }
}

const a = rect('1', 1, 0, 0)
const b = rect('1', 2, 10, 0) // divisa com a
const c = rect('1', 3, 20, 0) // divisa com b
const far = rect('1', 9, 200, 0)
const corner = rect('1', 4, 10, 20) // só toca a num vértice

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
    expect(lotsLabel('27', [5, 4])).toBe('Quadra 27 · Lotes 04, 05')
    expect(lotsLabel('A', [1])).toBe('Quadra A · Lote 01')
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
    const ids = raw.lots.map(([q, n]: [number | string, number]) => lotId(q, n))
    expect(new Set(ids).size).toBe(ids.length)
    // toda planta cabe no próprio quadro (coordenadas em metros, origem no canto superior esquerdo)
    for (const l of raw.lots) {
      const pts: number[] = l[6]
      for (let i = 0; i < pts.length; i += 2) {
        expect(pts[i]).toBeGreaterThanOrEqual(0)
        expect(pts[i]).toBeLessThanOrEqual(raw.meta.width)
        expect(pts[i + 1]).toBeGreaterThanOrEqual(0)
        expect(pts[i + 1]).toBeLessThanOrEqual(raw.meta.height)
      }
    }
  })

  it('Alto Bellevue: 383 lotes em 16 quadras (A–P), conforme o quadro de áreas da prancha', () => {
    const raw = JSON.parse(readFileSync(resolve('public/data/alto-bellevue-lotes.json'), 'utf8'))
    expect(raw.lots).toHaveLength(383)
    const quadras = new Set(raw.lots.map((l: [string]) => l[0]))
    expect([...quadras].sort().join('')).toBe('ABCDEFGHIJKLMNOP')
    // numeração contínua em cada quadra (1..n, sem lacunas)
    for (const q of quadras) {
      const ns = raw.lots.filter((l: [string]) => l[0] === q).map((l: [string, number]) => l[1]).sort((a: number, b: number) => a - b)
      expect(ns).toEqual(ns.map((_: number, i: number) => i + 1))
    }
    // área de lotes declarada: 143.141,91 m² (tolerância de 0,5%)
    const total = raw.lots.reduce((a: number, l: number[]) => a + (l[2] as number), 0)
    expect(Math.abs(total / 143141.91 - 1)).toBeLessThan(0.005)
  })
})

describe('busca de quadra e lote', () => {
  it.each([
    ['27 5', { q: '27', n: 5 }],
    ['Quadra 27, lote 05', { q: '27', n: 5 }],
    ['Q27 L5', { q: '27', n: 5 }],
    ['quadra a lote 3', { q: 'A', n: 3 }],
    ['A-03', { q: 'A', n: 3 }],
    ['B12', { q: 'B', n: 12 }],
    ['h', { q: 'H' }],
    ['07', { q: '7' }],
  ])('"%s"', (text, expected) => {
    expect(parseLotQuery(text)).toEqual(expected)
  })
  it('rejeita texto sem quadra', () => {
    expect(parseLotQuery('')).toBeNull()
    expect(parseLotQuery('casa bonita')).toBeNull()
  })
})
