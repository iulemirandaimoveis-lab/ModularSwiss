import { describe, expect, it } from 'vitest'
import { EMPTY_DRAFT, num, parseDraft, shapeOf, toSelectedLot } from '../ownLot'
import { packLot, unpackLot } from '../plot'

describe('num (medidas em pt-BR)', () => {
  it('aceita vírgula decimal, ponto decimal, milhar e unidade', () => {
    expect(num('12,5')).toBe(12.5)
    expect(num('12.5')).toBe(12.5)
    expect(num('1.200')).toBe(1200)
    expect(num('30 m')).toBe(30)
    expect(num('450 m²')).toBe(450)
    expect(Number.isNaN(num('abc'))).toBe(true)
  })
})

describe('shapeOf', () => {
  it('retângulo: área = frente × lateral e fecha', () => {
    const s = shapeOf({ front: 10, back: 10, left: 20, right: 20 })
    expect(s.area).toBeCloseTo(200, 0)
    expect(s.closes).toBe(true)
    expect(s.irregular).toBe(false)
  })
  it('trapézio: área entre os retângulos mínimo e máximo', () => {
    const s = shapeOf({ front: 12, back: 12.5, left: 30, right: 28 })
    expect(s.area).toBeGreaterThan(12 * 28)
    expect(s.area).toBeLessThan(12.5 * 30)
    expect(s.irregular).toBe(true)
  })
})

describe('parseDraft', () => {
  const ok = { ...EMPTY_DRAFT, front: '12', back: '12', left: '30', right: '30', city: 'Gravatá, PE' }
  it('valida medidas, cidade e matrícula', () => {
    const r = parseDraft({ ...EMPTY_DRAFT })
    expect('errors' in r && r.errors.front && r.errors.city).toBeTruthy()
    expect('errors' in parseDraft({ ...ok, front: '2' })).toBe(true)
    expect('errors' in parseDraft({ ...ok, registry: '<script>' })).toBe(true)
    const good = parseDraft({ ...ok, registry: '12.345' })
    expect('lot' in good && good.lot.registry).toBe('12.345')
  })
  it('área da matrícula prevalece sobre a calculada', () => {
    const r = parseDraft({ ...ok, deedArea: '400' })
    if (!('lot' in r)) throw new Error('esperado lote')
    expect(toSelectedLot(r.lot).area).toBe(400)
  })
})

describe('terreno no link do estudo', () => {
  it('ida e volta preserva o terreno próprio', () => {
    const r = parseDraft({ ...EMPTY_DRAFT, front: '15', back: '15', left: '32', right: '32', city: 'Recife, PE', registry: '9.876', corner: true, slope: 'aclive' })
    if (!('lot' in r)) throw new Error('esperado lote')
    const back = unpackLot(JSON.parse(JSON.stringify(packLot(toSelectedLot(r.lot)))))
    expect(back?.own).toMatchObject({ front: 15, city: 'Recife, PE', registry: '9.876', corner: true, slope: 'aclive' })
    expect(back?.area).toBe(480)
  })
  it('ida e volta preserva o lote real da planta', () => {
    const lot = { dev: 'alto-bellevue', q: 'A', ns: [3, 4], w: 28.4, d: 25, area: 705, status: 'disponivel' as const }
    expect(unpackLot(packLot(lot))).toEqual(lot)
  })
  it('rejeita conteúdo adulterado', () => {
    expect(unpackLot(null)).toBeNull()
    expect(unpackLot(['d', 'outro-lugar', 'A', [1], 10, 20, 200])).toBeNull()
    expect(unpackLot(['d', 'bougainville', '<b>', [1], 10, 20, 200])).toBeNull()
    expect(unpackLot(['p', 2, 10, 20, 20, 0, 0, 'plano', 'Recife, PE'])).toBeNull()
  })
})
