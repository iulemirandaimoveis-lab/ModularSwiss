import { describe, expect, it } from 'vitest'
import { allocateCents, channelMix, kpis, revenueIn } from './metrics'
import type { Reservation, Unit } from './types'

// 30/nov → 03/dez: 1 noite em novembro (R$ 400) e 2 em dezembro (R$ 900 + R$ 1.100)
const base: Reservation = {
  id: 'R1', unitId: 'U1', channel: 'booking', externalRef: 'BOO-1', guest: 'Teste', guests: 2,
  checkIn: '2026-11-30', checkOut: '2026-12-03', nights: 3,
  accommodation: 240_000, nightly: [40_000, 90_000, 110_000],
  cleaningFee: 15_000, channelFee: 36_000, status: 'completed', bookedAt: '2026-10-01',
}
const unit = { id: 'U1' } as Unit

describe('allocateCents', () => {
  it('reparte pelo maior resto e preserva o total', () => {
    expect(allocateCents(100, [1, 1, 1])).toEqual([34, 33, 33])
    const parts = allocateCents(123_457, [31_000, 48_000, 52_500, 29_900])
    expect(parts.reduce((a, v) => a + v, 0)).toBe(123_457)
    expect(parts.every(Number.isInteger)).toBe(true)
  })
  it('lida com pesos nulos e lista vazia', () => {
    expect(allocateCents(10, [0, 0])).toEqual([5, 5])
    expect(allocateCents(10, [])).toEqual([])
  })
})

describe('receita por noite', () => {
  it('atribui a diária real de cada noite ao mês em que ela cai', () => {
    const nov = revenueIn(base, '2026-11-01', '2026-12-01')
    const dez = revenueIn(base, '2026-12-01', '2027-01-01')
    expect(nov).toMatchObject({ nights: 1, revenue: 40_000 })
    expect(dez).toMatchObject({ nights: 2, revenue: 200_000 })
    // pelo rateio antigo seriam R$ 800 e R$ 1.600
    expect(nov.revenue + dez.revenue).toBe(base.accommodation)
  })
  it('comissão acompanha a receita e soma exatamente a comissão da reserva', () => {
    const nov = revenueIn(base, '2026-11-01', '2026-12-01')
    const dez = revenueIn(base, '2026-12-01', '2027-01-01')
    expect(nov.fee).toBeCloseTo(6_000)
    expect(nov.fee + dez.fee).toBeCloseTo(base.channelFee)
  })
  it('sem diárias por noite, volta ao rateio por noite', () => {
    const r = { ...base, nightly: undefined }
    expect(revenueIn(r, '2026-11-01', '2026-12-01').revenue).toBeCloseTo(80_000)
  })
  it('ignora diárias com tamanho incoerente', () => {
    const r = { ...base, nightly: [1, 2] }
    expect(revenueIn(r, '2026-12-01', '2027-01-01').revenue).toBeCloseTo(160_000)
  })
  it('kpis e mix por canal usam a diária real', () => {
    const k = kpis([base], [unit], '2026-12-01', '2027-01-01')
    expect(k.soldNights).toBe(2)
    expect(k.adr).toBeCloseTo(100_000)
    const [mix] = channelMix([base], [unit], '2026-11-01', '2026-12-01')
    expect(mix.revenue).toBe(40_000)
  })
})
