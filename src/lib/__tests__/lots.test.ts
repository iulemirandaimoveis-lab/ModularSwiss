import { describe, expect, it } from 'vitest'
import { gridBlock } from '../../data/developments/geometry'
import { DEVELOPMENTS } from '../../data/developments'
import { fitGroups, groupForLot, lotRange } from '../lots'

const lots = gridBlock({
  block: 'T', x: 0, width: 10, depth: 20, count: 6,
  rows: [{ row: 'r', street: 'Rua Teste', y: 0, firstNumber: 1 }],
  status: { 'T-03': 'vendido' },
})

describe('gridBlock', () => {
  it('gera lotes com área, testada e esquinas', () => {
    expect(lots).toHaveLength(6)
    expect(lots[0]).toMatchObject({ id: 'T-01', area: 200, front: 10, corner: true, status: 'disponivel' })
    expect(lots[2].status).toBe('vendido')
    expect(lots.filter((l) => l.corner).map((l) => l.id)).toEqual(['T-01', 'T-06'])
  })
})

describe('fitGroups', () => {
  it('não combina lotes através de um lote indisponível', () => {
    const ids = fitGroups(lots, { lots: 2 }).map((g) => g.map((l) => l.id).join('+'))
    expect(ids).toEqual(['T-01+T-02', 'T-04+T-05', 'T-05+T-06'])
  })

  it('exige o lote de esquina quando a regra pede', () => {
    const ids = fitGroups(lots, { lots: 3, corner: true }).map((g) => g.map((l) => l.id).join('+'))
    expect(ids).toEqual(['T-04+T-05+T-06'])
  })

  it('não mistura frentes diferentes da quadra', () => {
    const twoRows = gridBlock({
      block: 'R', x: 0, width: 10, depth: 20, count: 1,
      rows: [{ row: 'a', street: 'A', y: 0, firstNumber: 1 }, { row: 'b', street: 'B', y: 20, firstNumber: 2 }],
    })
    expect(fitGroups(twoRows, { lots: 2 })).toHaveLength(0)
  })
})

describe('groupForLot', () => {
  it('prioriza a combinação que começa no lote clicado', () => {
    expect(groupForLot(lots, { lots: 2 }, 'T-05')!.map((l) => l.id)).toEqual(['T-05', 'T-06'])
  })
  it('usa o lote como fim quando não cabe a partir dele', () => {
    expect(groupForLot(lots, { lots: 2 }, 'T-02')!.map((l) => l.id)).toEqual(['T-01', 'T-02'])
  })
  it('retorna undefined quando a tipologia não cabe', () => {
    expect(groupForLot(lots, { lots: 4 }, 'T-01')).toBeUndefined()
  })
  it('descreve o intervalo de lotes', () => {
    expect(lotRange(lots.slice(0, 1))).toBe('Lote T-01')
    expect(lotRange(lots.slice(0, 2))).toBe('Lotes T-01 a T-02')
  })
})

describe('integridade dos empreendimentos', () => {
  it.each(DEVELOPMENTS.map((d) => [d.slug, d] as const))('%s: ids únicos, unidades em metros e tipologias implantáveis', (_, d) => {
    expect(d.slug).toMatch(/^[a-z0-9-]+$/)
    expect(new Set(d.typologies.map((t) => t.id)).size).toBe(d.typologies.length)
    if (!d.map) return
    expect(d.map.units).toBe('m')
    expect(new Set(d.map.lots.map((l) => l.id)).size).toBe(d.map.lots.length)
    d.typologies.forEach((t) => expect(t.fit.lots).toBeGreaterThan(0))
  })
})
