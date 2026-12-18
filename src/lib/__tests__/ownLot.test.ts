import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../configurator'
import { EMPTY_DRAFT, num, parseDraft, shapeOf, toSelectedLot } from '../ownLot'
import { decodeStudy, encodeStudy } from '../studyLink'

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

describe('link do estudo', () => {
  it('ida e volta preserva terreno próprio e configuração', () => {
    const r = parseDraft({ ...EMPTY_DRAFT, front: '15', back: '15', left: '32', right: '32', city: 'Recife, PE', registry: '9.876', corner: true, slope: 'aclive' })
    if (!('lot' in r)) throw new Error('esperado lote')
    const s = { ...DEFAULT_CONFIG, finish: DEFAULT_CONFIG.finish, lot: toSelectedLot(r.lot) }
    const back = decodeStudy(encodeStudy(s))
    expect(back?.lot?.own).toMatchObject({ front: 15, city: 'Recife, PE', registry: '9.876', corner: true, slope: 'aclive' })
    expect(back?.counts).toEqual(s.counts)
    expect(back?.lot?.area).toBe(480)
  })
  it('rejeita conteúdo adulterado', () => {
    expect(decodeStudy('nao-e-base64!')).toBeNull()
    expect(decodeStudy(btoa(JSON.stringify([1, [99, 0, 0, 0, 0], 'x', 1, 0, 0, 0, null])))).toBeNull()
  })
})
