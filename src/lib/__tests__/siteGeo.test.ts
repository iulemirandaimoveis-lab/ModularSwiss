import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { hullOf, implant, inset, siteShape, toLocal, type P } from '../siteGeo'
import { chaletLayout, clearances } from '../chaletLayout'
import { CHALET_DEFAULT, activeTech, chaletEstimate, resolve } from '../chalet'
import { combine, loadLotMap, localParts } from '../lots'
import { packLot, unpackLot, type SelectedLot } from '../plot'
import { LOT_SETBACKS } from '../../data/content'

const rect = (w: number, d: number): P[] => [[0, 0], [w, 0], [w, d], [0, d]]

describe('sistema local do terreno', () => {
  it('leva a frente (vetor da planta) para +z sem espelhar', () => {
    // lote 10 × 20 na planta (y para baixo), rua embaixo: frente = (0, 1)
    const [poly] = toLocal([rect(10, 20)], [0, 1])
    const zs = poly.map((p) => p[1])
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(20)
    // canto (0, 20) da planta (frente, esquerda de quem olha da rua) fica na frente e à esquerda
    const i = 3
    expect(poly[i][1]).toBeCloseTo(10)
    expect(poly[i][0]).toBeCloseTo(-5)
  })
  it('rua à direita da planta: o lote gira 90° e a testada vira largura', () => {
    const [poly] = toLocal([rect(20, 10)], [1, 0])
    const xs = poly.map((p) => p[0])
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(10)
  })
  it('fecho convexo descarta vértices colineares das divisas quebradas do CAD', () => {
    const h = hullOf([[0, 0], [5, 0], [10, 0], [10, 20], [0, 20]])
    expect(h).toHaveLength(4)
  })
  it('classifica frente, fundos e laterais e mede cada divisa', () => {
    const sh = siteShape(null, { w: 10, d: 20, units: [{ w: 10 }] })
    const kinds = sh.edges.map((e) => e.kind).sort()
    expect(kinds).toEqual(['frente', 'fundos', 'lateral', 'lateral'])
    expect(sh.edges.find((e) => e.kind === 'frente')!.len).toBe(10)
    expect(sh.exact).toBe(false)
  })
})

describe('recuos e implantação', () => {
  const sh = siteShape(null, { w: 12, d: 25, units: [{ w: 12 }] })
  it('faixa edificável aplica os recuos por tipo de divisa', () => {
    const g = inset(sh.hull, sh.edges, { frente: 4, fundos: 2, lateral: 1.5 })!
    const xs = g.map((p) => p[0])
    const zs = g.map((p) => p[1])
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(9)
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(19)
    expect(Math.max(...zs)).toBeCloseTo(12.5 - 4)
  })
  it('recuo maior que o terreno não gera faixa', () => {
    expect(inset(sh.hull, sh.edges, { frente: 15, fundos: 15, lateral: 1 })).toBeNull()
  })
  it('casa estreita fica dentro dos recuos; larga demais passa das divisas', () => {
    expect(implant(sh, { x0: -4, x1: 4, z0: -5, z1: 5 }, { x0: -4, x1: 4, z0: 5, z1: 8 }).level).toBe('recuos')
    expect(implant(sh, { x0: -6, x1: 6, z0: -5, z1: 5 }, { x0: -4, x1: 4, z0: 5, z1: 8 }).level).toBe('divisa')
    expect(implant(sh, { x0: -9, x1: 9, z0: -5, z1: 5 }, { x0: -4, x1: 4, z0: 5, z1: 8 }).level).toBe('excede')
  })
  it('lazer sem espaço: a casa vai para o recuo de fundos e o deck se adapta', () => {
    const r = implant(sh, { x0: -4, x1: 4, z0: -7, z1: 7 }, { x0: -5, x1: 5, z0: 7, z1: 19 })
    expect(r.level).toBe('recuos')
    expect(r.yardFits).toBe(false)
    // fundos da casa no recuo de fundos (z = -12,5 + 2)
    expect(-7 + r.at[1]).toBeCloseTo(-12.5 + LOT_SETBACKS.back, 0)
  })
})

describe('terreno próprio irregular', () => {
  const own = { front: 15, back: 11, left: 30, right: 31, corner: false, slope: 'plano' as const, city: 'Gravatá' }
  const site: SelectedLot = { dev: 'proprio', q: '', ns: [], w: 15, d: 30, area: 390, own }
  it('desenha o trapézio das divisas informadas, com a frente maior voltada para a rua', () => {
    const sh = siteShape(site, { w: 15, d: 30, units: [{ w: 15 }] })
    expect(sh.exact).toBe(true)
    const f = sh.edges.find((e) => e.kind === 'frente')!
    const b = sh.edges.find((e) => e.kind === 'fundos')!
    expect(f.len).toBeCloseTo(15, 0)
    expect(b.len).toBeCloseTo(11, 0)
  })
  it('afastamentos reais respeitam os recuos de estudo', () => {
    const s = { ...CHALET_DEFAULT, terrain: 'proprio' as const, site, model: 'refugio', line: 'chale' as const }
    const lay = chaletLayout(resolve(s), activeTech(s))
    expect(lay.implant.level).toBe('recuos')
    const c = clearances(lay)
    expect(c.frente).toBeGreaterThanOrEqual(LOT_SETBACKS.front - 0.3)
    expect(c.fundos).toBeGreaterThanOrEqual(LOT_SETBACKS.back - 0.3)
    expect(Math.min(c.esquerda, c.direita)).toBeGreaterThanOrEqual(LOT_SETBACKS.side - 0.3)
    // o encaixe mostrado ao cliente é o da implantação real
    expect(chaletEstimate(s).lot.fit.kind).toBe('cabe')
  })
})

describe('lotes reais das plantas', () => {
  vi.stubGlobal('fetch', async (src: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public${src}`, 'utf8')) }))
  it('a frente do lote fica no lado curto, voltada para fora da quadra (≥ 90% dos lotes)', async () => {
    for (const src of ['/data/bougainville-lotes.json', '/data/alto-bellevue-lotes.json']) {
      const map = await loadLotMap(src)
      const ok = map.lots.filter((l) => {
        const sh = siteShape({ dev: 'x', q: l.q, ns: [l.n], w: l.w, d: l.d, area: l.area, parts: localParts(map, [l]) }, { w: l.w, d: l.d, units: [] })
        const f = sh.edges.filter((e) => e.kind === 'frente').reduce((a, e) => a + e.len, 0)
        return Math.abs(f - Math.min(l.w, l.d)) < Math.min(l.w, l.d) * 0.2
      })
      expect(ok.length / map.lots.length).toBeGreaterThan(0.9)
    }
  })
  it('contorno do lote viaja no link e é validado na leitura', async () => {
    const map = await loadLotMap('/data/alto-bellevue-lotes.json')
    const lots = map.lots.slice(0, 2)
    const site: SelectedLot = { dev: 'alto-bellevue', q: lots[0].q, ns: lots.map((l) => l.n), ...combine(lots), parts: localParts(map, lots) }
    const back = unpackLot(JSON.parse(JSON.stringify(packLot(site))))!
    expect(back.parts).toEqual(site.parts)
    const tampered = packLot(site)
    ;(tampered[9] as unknown[]) = [[[0, 0], [1e6, 0], [0, 1]]]
    expect(unpackLot(tampered)?.parts).toBeUndefined()
  })
})

describe('lotes somados em L', () => {
  it('a casa precisa caber nos lotes reais, não no fecho convexo da composição', () => {
    // dois lotes 10 × 20 em L: um na frente à esquerda, outro atrás à direita (diagonal)
    const a: P[] = [[-10, 0], [0, 0], [0, 20], [-10, 20]]
    const b: P[] = [[0, -20], [10, -20], [10, 0], [0, 0]]
    const sh = { ...siteShape(null, { w: 20, d: 40, units: [] }), parts: [a, b], hull: hullOf([...a, ...b]) }
    const edges = sh.hull.map((p, i) => {
      const q = sh.hull[(i + 1) % sh.hull.length]
      const len = Math.hypot(q[0] - p[0], q[1] - p[1])
      const nz = -(q[0] - p[0]) / len
      return { a: p, b: q, len, kind: (nz > 0.6 ? 'frente' : nz < -0.6 ? 'fundos' : 'lateral') as 'frente' | 'fundos' | 'lateral' }
    })
    // 16 m de largura cabem no fecho convexo (20 m), mas não em nenhum dos lotes de 10 m
    const r = implant({ ...sh, edges }, { x0: -8, x1: 8, z0: -4, z1: 4 }, { x0: -8, x1: 8, z0: 4, z1: 5 })
    expect(r.level).toBe('excede')
  })
})
