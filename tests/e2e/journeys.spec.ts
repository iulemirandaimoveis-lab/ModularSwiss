import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

/** Rola a página inteira para disparar conteúdo sob demanda (Reveal, lazy images). */
async function scrollAll(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 40))
    }
  })
  await page.waitForTimeout(1500) // aguarda o fim das animações de entrada antes de medir
}

test.use({ reducedMotion: 'reduce' })

const SEARCH = 'Buscar quadra e lote'
const loading = (page: Page) => expect(page.getByText('Carregando planta do loteamento…')).toBeHidden({ timeout: 15_000 })

/** abre o configurador já no terreno pedido (link ?planta=), como o cliente chega pelo WhatsApp */
async function openTerrain(page: Page, planta?: 'bougainville' | 'alto-bellevue' | 'proprio') {
  await page.goto(planta ? `/?planta=${planta}#configurador` : '/#configurador')
  const where = page.getByRole('radiogroup', { name: 'Onde você vai construir' })
  await where.scrollIntoViewIfNeeded()
  if (planta !== 'proprio') await loading(page)
  return where
}

async function searchLot(page: Page, text: string) {
  const search = page.getByRole('textbox', { name: SEARCH })
  await search.scrollIntoViewIfNeeded()
  await search.fill(text)
  await page.getByRole('button', { name: 'Ir', exact: true }).click()
}

async function pickLot(page: Page, q: string) {
  await openTerrain(page)
  await searchLot(page, q)
}

/** avança o Atelier até a etapa final (Resumo) pelo botão do painel */
async function toSummary(page: Page) {
  const atelier = page.getByLabel('Atelier de configuração')
  await atelier.scrollIntoViewIfNeeded()
  for (let i = 0; i < 10; i++) {
    const next = atelier.getByRole('button', { name: /^Próximo:/ })
    if (!(await next.count())) break
    await next.click()
  }
  await expect(atelier.getByRole('heading', { name: 'Resumo da sua casa' })).toBeVisible()
  return atelier
}

test('P0 · página carrega sem erros de console', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await scrollAll(page)
  expect(errors).toEqual([])
})

test('P0 · configurador único: terreno e projeto na mesma seção, sem segundo configurador', async ({ page }) => {
  await openTerrain(page)
  await expect(page.locator('#etapa-terreno')).toBeVisible()
  await expect(page.locator('#etapa-projeto').getByLabel('Atelier de configuração')).toBeVisible()
  await expect(page.locator('#configurador').getByRole('tablist')).toHaveCount(0)
  await expect(page.getByLabel('Atelier de configuração')).toHaveCount(1)
})

test('P0 · planta real: buscar lote → terreno aplicado → anexado ao formulário', async ({ page }) => {
  await pickLot(page, 'quadra 27 lote 5')
  await expect(page.getByText('Quadra 27 · Lote 05')).toBeVisible()
  await page.evaluate(() => (window.location.hash = '#contato'))
  await expect(page.locator('#contato form').getByText(/Bougainvillea, Quadra 27, lote 05/)).toBeVisible()
})

test('P0 · lote real: implantação no contorno da planta, com afastamentos e vista de cima', async ({ page }) => {
  await pickLot(page, 'quadra 27 lote 5')
  const atelier = page.getByLabel('Atelier de configuração')
  await atelier.scrollIntoViewIfNeeded()
  await atelier.getByRole('button', { name: /^Chalé Refúgio/ }).click()
  // o cartão do terreno traz o resultado da implantação real e os afastamentos medidos
  const card = atelier.getByRole('button', { name: /Implantada dentro dos recuos.*Ver a implantação no terreno/ })
  await expect(card).toBeVisible()
  await expect(card).toContainText(/Frente \d+(,\d)? m, fundos \d+(,\d)? m, laterais/)
  await card.click()
  await expect(page.getByRole('button', { name: 'Voltar à vista da casa' })).toHaveAttribute('aria-pressed', 'true')
})

test('P0 · Alto Bellevue: lote real → coleção completa (Quadrados e Chalés) com o encaixe de cada projeto', async ({ page }) => {
  await openTerrain(page, 'alto-bellevue')
  await expect(page.getByRole('img', { name: /Planta do loteamento Alto Bellevue/ })).toBeVisible()
  await searchLot(page, 'quadra a lote 3')
  const card = page.getByRole('group', { name: 'Terreno escolhido' })
  await expect(card.getByText('Quadra A · Lote 03')).toBeVisible()
  await expect(card.getByText(/de 6 projetos|Toda a coleção cabe/)).toBeVisible()
  await card.getByRole('button', { name: 'Escolher o projeto' }).click()

  const atelier = page.getByLabel('Atelier de configuração')
  await expect(atelier.getByText('Linha Quadrados', { exact: true })).toBeVisible()
  await expect(atelier.getByText('Linha Chalés', { exact: true })).toBeVisible()
  for (const name of ['Residência Padrão', 'Residência Dupla', 'Residência Esquina', 'Chalé Refúgio', 'Chalé Ampliado', 'Chalé Resort']) {
    await expect(atelier.getByRole('button', { name: new RegExp(name) })).toHaveCount(1)
  }
  await expect(atelier.getByText(/Quadra A, lote 03/).first()).toBeVisible()
  await page.evaluate(() => (window.location.hash = '#contato'))
  await expect(page.locator('#contato form').getByText(/Alto Bellevue, Quadra A, lote 03/)).toBeVisible()
})

test('P1 · Alto Bellevue sem lote escolhido: chalés disponíveis no lote mediano', async ({ page }) => {
  await openTerrain(page, 'alto-bellevue')
  const atelier = page.getByLabel('Atelier de configuração')
  await atelier.scrollIntoViewIfNeeded()
  await atelier.getByRole('button', { name: /Chalé Resort/ }).click()
  await expect(atelier.getByRole('button', { name: /Chalé Resort/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(atelier.getByText('lote-padrão, escolha o seu no mapa')).toBeVisible()
})

test('P0 · lote vendido: status da planilha e projetos que cabem no lote', async ({ page }) => {
  await pickLot(page, 'quadra 27 lote 5')
  const card = page.getByRole('group', { name: 'Terreno escolhido' })
  await expect(card.getByText('Vendido', { exact: true })).toBeVisible()
  await expect(card.getByText(/É o proprietário\?/)).toBeVisible()
  await expect(card.getByText(/de 6 projetos|Toda a coleção cabe/)).toBeVisible()
  await page.evaluate(() => (window.location.hash = '#contato'))
  await expect(page.locator('#contato form').getByText(/Quadra 27, lote 05 .*vendido/)).toBeVisible()
})

test('P1 · lote disponível exibe o preço de tabela à parte da faixa da casa', async ({ page }) => {
  await pickLot(page, 'quadra 27 lote 7')
  const card = page.getByRole('group', { name: 'Terreno escolhido' })
  await expect(card.getByText('Disponível', { exact: true })).toBeVisible()
  await expect(card.getByText(/Terreno R\$\s?174\.600/)).toBeVisible()
})

test('P1 · camada "Projetos que cabem" classifica os lotes pela coleção', async ({ page }) => {
  await openTerrain(page)
  await page.getByRole('button', { name: 'Projetos que cabem' }).click()
  await expect(page.getByText('Refúgio e Padrão')).toBeVisible({ timeout: 15_000 })
})

test('WCAG 2.2 AA · configurador com lote escolhido e coleção', async ({ page }) => {
  await pickLot(page, 'quadra 27 lote 5')
  await expect(page.getByRole('group', { name: 'Terreno escolhido' }).getByText('Quadra 27 · Lote 05')).toBeVisible()
  await page.waitForTimeout(800)
  const { violations } = await new AxeBuilder({ page })
    .include('#configurador')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .exclude('canvas')
    .analyze()
  const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
})

test('P1 · empreendimento em foco leva à planta de lotes', async ({ page }) => {
  await page.goto('/#bougainville-lotes')
  await page.getByRole('link', { name: /Escolher lote na planta/ }).first().click()
  await expect(page.getByRole('radiogroup', { name: 'Onde você vai construir' }).getByRole('radio', { name: /Bougainvillea/ })).toHaveAttribute('aria-checked', 'true')
})

test('P1 · lote inexistente gera mensagem clara (prevenção de erro)', async ({ page }) => {
  await page.goto('/?modo=lote#configurador')
  const search = page.getByRole('textbox', { name: 'Buscar quadra e lote' })
  await search.scrollIntoViewIfNeeded()
  await expect(page.getByText('Carregando planta do loteamento…')).toBeHidden({ timeout: 15_000 })
  await search.fill('Quadra 27, lote 999')
  await page.getByRole('button', { name: 'Ir', exact: true }).click()
  await expect(page.getByText(/Lote 999 da quadra 27 não encontrado/)).toBeVisible()
})

test('P0 · pré-reserva: valida, registra no CRM e marca o lote como reservado', async ({ page, reservas }) => {
  await openTerrain(page, 'alto-bellevue')
  await searchLot(page, 'B 7')
  const card = page.getByRole('group', { name: 'Terreno escolhido' })
  await expect(card.getByText('Quadra B · Lote 07')).toBeVisible()
  await card.getByRole('button', { name: 'Pré-reservar este terreno' }).click()
  const form = card.getByRole('form', { name: /Pré-reserva/ })
  await form.getByRole('button', { name: 'Confirmar pré-reserva' }).click()
  await expect(form.getByText('Informe seu nome')).toBeVisible()
  await expect(form.getByText('Necessário para registrar a pré-reserva')).toBeVisible()

  await form.getByLabel('Nome', { exact: true }).fill('Maria Souza')
  await form.getByLabel('E-mail', { exact: true }).fill('maria@exemplo.com.br')
  await form.getByLabel('Telefone (WhatsApp)').fill('(87) 99999-0000')
  await form.getByRole('checkbox').check()
  await form.getByRole('button', { name: 'Confirmar pré-reserva' }).click()

  await expect(card.getByText('Pré-reserva registrada')).toBeVisible()
  await expect(card.getByText('MS-TESTE123')).toBeVisible()
  expect(reservas).toHaveLength(1)
  expect(reservas[0]).toMatchObject({ dev: 'alto-bellevue', q: 'B', ns: [7], consent: true })
  // após a confirmação, a situação comercial do lote passa a "Reservado"
  await expect(card.getByText('Reservado', { exact: true })).toBeVisible()
})

test('P1 · pré-reserva concorrente: outra pessoa reservou antes', async ({ page }) => {
  await openTerrain(page, 'alto-bellevue')
  await searchLot(page, 'A 5')
  const card = page.getByRole('group', { name: 'Terreno escolhido' })
  await card.getByRole('button', { name: 'Pré-reservar este terreno' }).click()
  const form = card.getByRole('form', { name: /Pré-reserva/ })
  await form.getByLabel('Nome', { exact: true }).fill('João Lima')
  await form.getByLabel('E-mail', { exact: true }).fill('joao@exemplo.com.br')
  await form.getByLabel('Telefone (WhatsApp)').fill('87988887777')
  await form.getByRole('checkbox').check()
  await form.getByRole('button', { name: 'Confirmar pré-reserva' }).click()
  await expect(form.getByRole('alert')).toContainText('acabou de ser pré-reservado')
})

test('P1 · link direto abre a planta do Alto Bellevue', async ({ page }) => {
  await page.goto('/?planta=alto-bellevue#configurador')
  await expect(page.getByRole('radiogroup', { name: 'Onde você vai construir' }).getByRole('radio', { name: /Alto Bellevue/ })).toHaveAttribute('aria-checked', 'true')
})

test('P0 · formulário valida campos obrigatórios', async ({ page }) => {
  await page.goto('/#contato')
  const form = page.locator('#contato form')
  await form.getByRole('button', { name: /Solicitar estudo técnico/ }).click()
  await expect(form.getByText('Informe seu nome')).toBeVisible()
  await expect(form.getByText('E-mail inválido')).toBeVisible()
  await expect(form.getByText('Necessário para retornarmos o contato')).toBeVisible()
})

test('WCAG 2.2 AA · sem violações críticas ou sérias', async ({ page }) => {
  await page.goto('/')
  await scrollAll(page)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    // canvas WebGL do 3D é decorativo e coberto por rótulos próprios
    .exclude('canvas')
    // texto incidental (marca d'água), isento de contraste pelo WCAG 1.4.3
    .exclude('[data-decorative]')
    .analyze()
  const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
})

test('P1 · Host OS: código de acesso libera a demonstração e os módulos financeiros', async ({ page }) => {
  await page.goto('/portal/')
  await expect(page.getByRole('heading', { name: 'Acesso à demonstração' })).toBeVisible()
  const keypad = page.getByRole('group', { name: 'Teclado numérico' })
  for (const d of '1111') await keypad.getByRole('button', { name: d, exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Código incorreto' })).toBeVisible()
  for (const d of '2020') await keypad.getByRole('button', { name: d, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Visão geral' })).toBeVisible()

  await page.goto('/portal/#pagamentos')
  await expect(page.getByRole('heading', { name: 'Para onde foi cada real' })).toBeVisible()
  await page.goto('/portal/#fiscal')
  await expect(page.getByRole('article', { name: 'Documento da NFS-e selecionada' })).toBeVisible()

  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
})

async function fillOwnLot(page: Page, sides: [string, string, string, string], city: string, registry?: string) {
  const where = await openTerrain(page)
  await where.getByRole('radio', { name: /Meu terreno/ }).click()
  await page.getByLabel(/^Frente/).fill(sides[0])
  await page.getByLabel(/^Fundos/).fill(sides[1])
  await page.getByLabel(/^Lateral esquerda/).fill(sides[2])
  await page.getByLabel(/^Lateral direita/).fill(sides[3])
  await page.getByLabel('Cidade e estado').fill(city)
  if (registry) await page.getByLabel(/Nº da matrícula/).fill(registry)
  await page.getByRole('button', { name: 'Usar este terreno' }).click()
  await expect(page.getByRole('button', { name: /Terreno em uso no estudo/ })).toBeDisabled()
}

test('P0 · terreno próprio: validação, medidas e matrícula → resumo → WhatsApp com mensagem pronta e PDF', async ({ page, context }) => {
  // percorre as 7 etapas (cada uma remonta a casa) e gera o PDF com a captura 3D: no WebGL por software da CI passa de 30 s
  test.slow()
  await context.route('https://wa.me/**', (r) => r.fulfill({ body: 'ok', contentType: 'text/plain' }))
  const where = await openTerrain(page)
  await where.getByRole('radio', { name: /Meu terreno/ }).click()
  // validação: sem medidas, o cursor vai ao primeiro campo com erro
  await page.getByRole('button', { name: 'Usar este terreno' }).click()
  await expect(page.getByLabel(/^Frente/)).toBeFocused()

  await fillOwnLot(page, ['12', '12,5', '30', '28'], 'Gravatá, PE', '12.345')
  await expect(page).toHaveURL(/planta=proprio/)

  const atelier = await toSummary(page)
  await expect(atelier.getByText(/Gravatá, PE/).first()).toBeVisible()
  const popupP = context.waitForEvent('page')
  const downloadP = page.waitForEvent('download')
  await atelier.getByRole('button', { name: 'Enviar estudo pelo WhatsApp' }).click()
  const url = new URL((await popupP).url())
  expect(url.host + url.pathname).toBe('wa.me/5581986141487')
  const text = url.searchParams.get('text') ?? ''
  expect(text).toMatch(/Estudo MS-PRP-/)
  expect(text).toContain('Gravatá, PE')
  expect(text).toContain('12.345')
  expect(text).toContain('chale=')
  const download = await downloadP
  expect(download.suggestedFilename()).toMatch(/^Modular-Swiss-estudo-MS-[A-Z0-9-]+\.pdf$/)
})

test('P1 · link do estudo reabre o terreno próprio e o projeto', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await fillOwnLot(page, ['15', '15', '32', '32'], 'Recife, PE')
  const atelier = page.getByLabel('Atelier de configuração')
  await atelier.scrollIntoViewIfNeeded()
  await atelier.getByRole('button', { name: /Chalé Resort/ }).click()
  await atelier.getByRole('button', { name: 'Copiar link desta configuração' }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/[?&]chale=/)
  expect(link).toMatch(/[?&]planta=proprio/)

  const fresh = await context.newPage()
  await fresh.goto(link)
  await expect(fresh.getByRole('radio', { name: /Meu terreno/ })).toHaveAttribute('aria-checked', 'true')
  const again = fresh.getByLabel('Atelier de configuração')
  await again.scrollIntoViewIfNeeded()
  await expect(again.getByRole('button', { name: /Chalé Resort/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(again.getByText(/Recife, PE/).first()).toBeVisible()
})

test('P1 · link antigo (?estudo=) do configurador por módulos reabre o terreno próprio', async ({ page }) => {
  // formato enviado pelo WhatsApp antes da unificação: [versão, módulos, acabamento, pavimentos, garagem, piscina, solar, lote]
  const packed = [1, [1, 1, 2, 0, 1], 'zermatt', 1, 0, 0, 0, ['p', 12, 12, 30, 30, 0, 0, 'plano', 'Gravatá, PE', '', '', '']]
  const estudo = Buffer.from(JSON.stringify(packed)).toString('base64url')
  await page.goto(`/?modo=lote&planta=proprio&estudo=${estudo}#palco-3d`)
  await expect(page.getByRole('radio', { name: /Meu terreno/ })).toHaveAttribute('aria-checked', 'true')
  const atelier = page.getByLabel('Atelier de configuração')
  await atelier.scrollIntoViewIfNeeded()
  await expect(atelier.getByText(/Gravatá, PE/).first()).toBeVisible()
})

test('P1 · Atelier: o resumo final envia pelo WhatsApp com o mesmo padrão', async ({ page, context }) => {
  // percorre as 7 etapas (cada uma remonta a casa) e gera o PDF com a captura 3D: no WebGL por software da CI passa de 30 s
  test.slow()
  await context.route('https://wa.me/**', (r) => r.fulfill({ body: 'ok', contentType: 'text/plain' }))
  await openTerrain(page, 'alto-bellevue')
  const atelier = await toSummary(page)
  const popupP = context.waitForEvent('page')
  await atelier.getByRole('button', { name: 'Enviar estudo pelo WhatsApp' }).click()
  const url = new URL((await popupP).url())
  expect(url.pathname).toBe('/5581986141487')
  expect(url.searchParams.get('text')).toMatch(/Estudo MS-ABV-/)
  expect(url.searchParams.get('text')).toContain('chale=')
})
