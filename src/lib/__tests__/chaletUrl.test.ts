import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * Links abertos pelo cliente (WhatsApp, PDF): a loja lê a URL ao carregar o módulo.
 * Cada caso recarrega o módulo com a URL do link, como acontece no navegador.
 */
async function openWith(url: string) {
  vi.resetModules()
  vi.stubGlobal('window', { location: new URL(url), history: { replaceState() {} }, addEventListener() {}, removeEventListener() {} })
  return (await import('../chalet')).chaletStore.get()
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('links compartilhados', () => {
  it('?chale= reabre terreno, lote próprio, projeto e acabamentos', async () => {
    const { chaletStore, shareUrl } = await import('../chalet')
    chaletStore.setSite({ dev: 'proprio', q: '', ns: [], w: 15, d: 32, area: 480, own: { front: 15, back: 15, left: 32, right: 32, corner: false, slope: 'plano', city: 'Recife, PE' } })
    chaletStore.pickModel('resort')
    const link = shareUrl(chaletStore.get(), 'https://modularswiss.com.br/')
    const s = await openWith(link)
    expect(s.terrain).toBe('proprio')
    expect(s.model).toBe('resort')
    expect(s.site?.own?.city).toBe('Recife, PE')
    expect(s.touched).toBe(true)
  })

  it('?estudo= do configurador por módulos (antes da unificação) mantém o terreno próprio', async () => {
    const packed = [1, [1, 1, 2, 0, 1], 'zermatt', 1, 0, 0, 0, ['p', 12, 12, 30, 30, 0, 0, 'plano', 'Gravatá, PE', '', '12.345', '']]
    const estudo = Buffer.from(JSON.stringify(packed)).toString('base64url')
    const s = await openWith(`https://modularswiss.com.br/?modo=lote&planta=proprio&estudo=${estudo}#palco-3d`)
    expect(s.terrain).toBe('proprio')
    expect(s.site?.own).toMatchObject({ front: 12, left: 30, city: 'Gravatá, PE', registry: '12.345' })
  })

  it('link adulterado não quebra a página: cai na configuração padrão', async () => {
    const s = await openWith('https://modularswiss.com.br/?chale=%%%nao-e-base64&planta=alto-bellevue')
    expect(s.terrain).toBe('alto-bellevue')
    expect(s.site).toBeNull()
  })
})
