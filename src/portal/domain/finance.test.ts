import { describe, expect, it } from 'vitest'
import { anticipationCost, carneLeao, gatewayFee, iss, settlementDate, splitPayment } from './finance'

describe('gateway', () => {
  it('cobra MDR por meio de pagamento', () => {
    expect(gatewayFee('pix', 100_000)).toBe(990)
    expect(gatewayFee('boleto', 100_000)).toBe(349)
    expect(gatewayFee('credit', 100_000)).toBe(3490)
    // 3x: MDR à vista + 2 parcelas adicionais
    expect(gatewayFee('credit', 100_000, 3)).toBe(Math.round(100_000 * (0.0349 + 2 * 0.0129)))
  })

  it('liquida conforme o meio e o canal', () => {
    expect(settlementDate('pix', '2026-12-01', 'direct', '2026-12-20', '2026-12-23')).toBe('2026-12-01')
    expect(settlementDate('boleto', '2026-12-01', 'direct', '2026-12-20', '2026-12-23')).toBe('2026-12-03')
    expect(settlementDate('credit', '2026-12-01', 'direct', '2026-12-20', '2026-12-23')).toBe('2026-12-31')
    expect(settlementDate('ota', '2026-12-01', 'airbnb', '2026-12-20', '2026-12-23')).toBe('2026-12-21')
    expect(settlementDate('ota', '2026-12-01', 'booking', '2026-12-20', '2026-12-23')).toBe('2026-12-30')
  })

  it('antecipação é pro rata pelos dias', () => {
    expect(anticipationCost(100_000, 30)).toBe(1990)
    expect(anticipationCost(100_000, 0)).toBe(0)
  })
})

describe('split', () => {
  const cases = [
    { gross: 312_345, accommodation: 290_345, cleaningFee: 22_000, channelFee: 48_413, gatewayFee: 0, platformRate: 0.2 },
    { gross: 101_101, accommodation: 79_101, cleaningFee: 22_000, channelFee: 0, gatewayFee: 1_001, platformRate: 0.18 },
    { gross: 22_000, accommodation: 0, cleaningFee: 22_000, channelFee: 3_300, gatewayFee: 0, platformRate: 0.2 },
  ]
  it.each(cases)('as partes somam exatamente o valor cobrado (%#)', (c) => {
    const s = splitPayment(c)
    expect(s.channel + s.gateway + s.platform + s.cleaning + s.owner).toBe(c.gross)
    expect(s.platform).toBeGreaterThanOrEqual(0)
  })
  it('taxa da plataforma incide sobre diárias líquidas de comissão', () => {
    const s = splitPayment(cases[0])
    expect(s.platform).toBe(Math.round((290_345 - 48_413) * 0.2))
  })
})

describe('fiscal', () => {
  it('ISS sobre o valor do serviço', () => {
    expect(iss(350_000)).toBe(17_500)
    expect(iss(350_000, 0.02)).toBe(7_000)
  })
  it('carnê-leão: isento até R$ 5.000 com o redutor de 2026', () => {
    expect(carneLeao(480_000, 0).tax).toBe(0)
  })
  it('carnê-leão: deduções reduzem a base e o redutor some acima de R$ 7.350', () => {
    const c = carneLeao(2_000_000, 600_000)
    expect(c.base).toBe(1_400_000)
    expect(c.reducer).toBe(0)
    expect(c.tax).toBe(Math.round(1_400_000 * 0.275 - 90_873))
  })
})
