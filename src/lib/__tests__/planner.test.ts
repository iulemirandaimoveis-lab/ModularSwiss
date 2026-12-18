import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LOT_RULES } from '../../data/content'
import { budget, estimate, layoutMassing } from '../configurator'
import { DEFAULT_BRIEF, capacity, study } from '../planner'

/** planta real do Bougainvillea: [q, n, área, testada, profundidade, traçado, pts] */
const raw = JSON.parse(readFileSync(resolve(__dirname, '../../../public/data/bougainville-lotes.json'), 'utf8')) as {
  lots: [number, number, number, number, number, number, number[]][]
}
const real = (q: number, n: number) => {
  const l = raw.lots.find((x) => x[0] === q && x[1] === n)!
  return { dev: 'bougainville', q: String(q), ns: [n], area: l[2], w: l[3], d: l[4] }
}

const typical = { dev: 'bougainville', q: '1', ns: [1], w: 10, d: 21.2, area: 212 } // lote mediano do loteamento
const double = { dev: 'bougainville', q: '1', ns: [1, 2], w: 20, d: 21.2, area: 424 }

describe('motor de implantação · lotes estreitos', () => {
  it('lote de 10 m recebe o programa da Residência Padrão (3 suítes + 2 vagas) em implantação linear', () => {
    const s = study(typical, { ...DEFAULT_BRIEF, suites: 3, garage: 2 })
    const best = s.options[0]
    expect(best.config.counts.suite).toBe(3)
    expect(best.config.garage).toBe(2)
    expect(best.massing.mode).toBe('linear')
    expect(best.massing.fit.fits).toBe(true)
  })
  it('módulo girado mantém a área construída', () => {
    const cfg = study(typical, DEFAULT_BRIEF).options[0].config
    const m = layoutMassing(cfg)
    expect(m.modules.filter((x) => x.rot).length).toBe(m.modules.length)
    expect(estimate(cfg).built).toBe(m.modules.filter((x) => x.kind !== 'deck').reduce((a, x) => a + x.width * 6, 0))
  })
})

describe('estudo de viabilidade', () => {
  it('toda opção cabe no lote e respeita ocupação e permeabilidade', () => {
    for (const lot of [typical, double, real(27, 5), real(10, 3)]) {
      for (const o of study(lot, { ...DEFAULT_BRIEF, suites: 2 }).options) {
        expect(o.massing.fit.fits).toBe(true)
        expect(o.massing.fit.occupancy!).toBeLessThanOrEqual(LOT_RULES.maxOccupancy + 1e-6)
        expect(o.massing.fit.permeable!).toBeGreaterThanOrEqual(LOT_RULES.minPermeable - 1e-6)
      }
    }
  })
  it('opções distintas, com o Equilibrado primeiro e o Essencial mais barato que ele', () => {
    const s = study(double, { ...DEFAULT_BRIEF, suites: 4, pool: true })
    expect(s.options[0].id).toBe('equilibrado')
    const ids = s.options.map((o) => JSON.stringify(o.config.counts) + o.config.floors + o.config.garage + o.config.pool)
    expect(new Set(ids).size).toBe(ids.length)
    const ess = s.options.find((o) => o.id === 'essencial')
    if (ess) expect(ess.est.high).toBeLessThanOrEqual(s.options[0].est.high)
  })
  it('respeita o teto de investimento pelo limite superior da faixa', () => {
    const free = study(double, { ...DEFAULT_BRIEF, suites: 3 })
    const cap = Math.min(...free.options.map((o) => o.est.high))
    const s = study(double, { ...DEFAULT_BRIEF, suites: 3, budget: cap })
    expect(s.options.length).toBeGreaterThan(0)
    s.options.forEach((o) => expect(o.est.high).toBeLessThanOrEqual(cap))
  })
  it('teto inviável explica o investimento mínimo', () => {
    const s = study(typical, { ...DEFAULT_BRIEF, suites: 3, budget: 100_000 })
    expect(s.options).toEqual([])
    expect(s.blocker).toMatch(/teto/)
  })
  it('programa que não cabe informa a capacidade do lote', () => {
    const s = study(typical, { ...DEFAULT_BRIEF, suites: 6 })
    expect(s.options).toEqual([])
    expect(s.blocker).toMatch(/comporta até \d/)
  })
  it('somar lotes aumenta a capacidade construtiva', () => {
    expect(capacity(double).suites).toBeGreaterThanOrEqual(capacity(typical).suites)
    expect(capacity(typical).suites).toBeGreaterThanOrEqual(3)
  })
  it('é determinístico', () => {
    const a = study(real(27, 5), DEFAULT_BRIEF)
    const b = study(real(27, 5), DEFAULT_BRIEF)
    expect(a.options.map((o) => o.est.high)).toEqual(b.options.map((o) => o.est.high))
  })
})

describe('orçamento item a item', () => {
  it('a soma das linhas é o total da faixa e o terreno fica fora da casa', () => {
    const cfg = study(double, { ...DEFAULT_BRIEF, suites: 4, pool: true }).options[0].config
    const b = budget(cfg)
    expect(b.lines.reduce((a, l) => a + l.value, 0)).toBeCloseTo(b.total, 6)
    expect(b.land).toBeNull()
    const withLand = budget({ ...cfg, lot: { ...cfg.lot!, status: 'disponivel', price: 180_000 } })
    expect(withLand.land).toBe(180_000)
    expect(withLand.total).toBeCloseTo(b.total, 6)
    expect(budget({ ...cfg, lot: { ...cfg.lot!, status: 'vendido', price: 180_000 } }).land).toBeNull()
  })
})
