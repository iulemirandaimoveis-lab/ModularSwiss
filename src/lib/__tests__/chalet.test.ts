import { describe, expect, it } from 'vitest'
import { ALL_MODELS, DEVELOPMENTS } from '../../data/chalets'
import { CHALET_DEFAULT, chaletEstimate, fitOf, lotInfo, lotsFor, shareUrl } from '../chalet'
import { chaletDoc } from '../studyShare'
import { toSelectedLot } from '../ownLot'

const dev = (id: string) => DEVELOPMENTS.find((d) => d.id === id)!

describe('coleção completa em todos os terrenos', () => {
  it('cada projeto tem composição de lotes em cada empreendimento', () => {
    for (const d of DEVELOPMENTS) for (const m of ALL_MODELS) expect(lotsFor(m, d.lot)).toBeGreaterThan(0)
  })
  it('Bougainvillea: 1, 2 e 4 lotes de 10 × 20 m', () => {
    expect(ALL_MODELS.map((m) => lotsFor(m, dev('bougainville').lot))).toEqual(ALL_MODELS.map((m) => m.lots))
  })
  it('Alto Bellevue: chalés e quadrados disponíveis, somando lotes de 14 m', () => {
    const resort = ALL_MODELS.find((m) => m.id === 'resort')!
    expect(lotsFor(resort, dev('alto-bellevue').lot)).toBe(3)
    const info = lotInfo({ terrain: 'alto-bellevue', site: null, model: 'resort' })
    expect(info.fit.kind).toBe('cabe')
    expect(info.w).toBe(42)
  })
})

describe('encaixe no terreno', () => {
  const ampliado = ALL_MODELS.find((m) => m.id === 'ampliado')!
  it('cabe, cabe com ajuste ou terreno pequeno', () => {
    expect(fitOf(ampliado, { w: 20, d: 20, area: 400 }).kind).toBe('cabe')
    expect(fitOf(ampliado, { w: 20, d: 30, area: 600 }).kind).toBe('cabe')
    // girado: 30 × 20 também comporta a pegada de 20 × 20
    expect(fitOf(ampliado, { w: 30, d: 20, area: 600 }).kind).toBe('cabe')
    expect(fitOf(ampliado, { w: 15, d: 40, area: 600 }).kind).toBe('ajuste')
    expect(fitOf(ampliado, { w: 12, d: 25, area: 300 }).kind).toBe('pequeno')
  })
  it('o lote real ou próprio substitui o lote-padrão', () => {
    const site = toSelectedLot({ front: 12, back: 12, left: 30, right: 30, corner: false, slope: 'plano', city: 'Recife, PE' })
    const info = lotInfo({ terrain: 'proprio', site, model: 'refugio' })
    expect(info.real).toBe(true)
    expect(info.area).toBe(360)
    expect(info.fit.kind).toBe('cabe')
  })
})

describe('estudo', () => {
  it('link e PDF levam o terreno escolhido', () => {
    const site = { dev: 'alto-bellevue', q: 'C', ns: [7], w: 16, d: 30, area: 480 }
    const s = { ...CHALET_DEFAULT, terrain: 'alto-bellevue' as const, site, model: 'refugio' as const }
    const url = new URL(shareUrl(s, 'https://modularswiss.com.br/'))
    expect(url.searchParams.get('planta')).toBe('alto-bellevue')
    expect(url.searchParams.get('chale')).toBeTruthy()
    const doc = chaletDoc(s, new Date(2026, 0, 1))
    expect(doc.sections[0].rows.map((r) => r[1]).join(' ')).toMatch(/Quadra C, lote 07/)
    expect(doc.warnings).toEqual([])
    expect(chaletEstimate(s).lot.size).toBe('16 × 30 m')
  })
  it('sem lote escolhido, o estudo avisa que usa o lote-padrão', () => {
    const doc = chaletDoc({ ...CHALET_DEFAULT, terrain: 'alto-bellevue' })
    expect(doc.warnings.join(' ')).toMatch(/lote mediano/)
  })
})
