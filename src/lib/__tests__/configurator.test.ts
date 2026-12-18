import { describe, expect, it } from 'vitest'
import { ESTIMATE, configStore, estimate } from '../configurator'

describe('estimate', () => {
  const base = configStore.get()

  it('gera faixa coerente e prazo positivo', () => {
    const e = estimate(base)
    expect(e.low).toBeLessThan(e.high)
    expect(e.high / e.low).toBeCloseTo(ESTIMATE.rangeHigh / ESTIMATE.rangeLow, 1)
    expect(e.weeks).toBeGreaterThanOrEqual(ESTIMATE.baseWeeks)
  })

  it('sobrado custa mais e leva mais tempo que térreo com os mesmos módulos', () => {
    const one = estimate({ ...base, floors: 1 })
    const two = estimate({ ...base, floors: 2 })
    expect(two.low).toBeGreaterThan(one.low)
    expect(two.weeks - one.weeks).toBe(ESTIMATE.twoFloorWeeks)
  })

  it('deck não conta como área construída', () => {
    const noDeck = estimate({ ...base, counts: { ...base.counts, deck: 0 } })
    const withDeck = estimate({ ...base, counts: { ...base.counts, deck: 1 } })
    expect(withDeck.built).toBe(noDeck.built)
    expect(withDeck.deck).toBeGreaterThan(0)
  })
})
