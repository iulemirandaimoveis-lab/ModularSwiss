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

test('P0 · página carrega sem erros de console', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await scrollAll(page)
  expect(errors).toEqual([])
})

test('P0 · planta real: buscar lote → terreno aplicado → anexado ao formulário', async ({ page }) => {
  await page.goto('/?modo=lote#configurador')
  const search = page.getByRole('textbox', { name: 'Buscar quadra e lote' })
  await search.scrollIntoViewIfNeeded()
  await expect(page.getByText('Carregando planta do loteamento…')).toBeHidden({ timeout: 15_000 })
  await search.fill('Quadra 27, lote 05')
  await page.getByRole('button', { name: 'Ir', exact: true }).click()
  await expect(page.getByText('Quadra 27 · Lote 05')).toBeVisible()

  // mesma sessão (sem recarregar): o estado do configurador vive em memória
  await page.evaluate(() => (window.location.hash = '#contato'))
  await expect(page.locator('#contato form').getByText(/Bougainville, Quadra 27, lote 05/)).toBeVisible()
})

async function pickLot(page: Page, q: string) {
  await page.goto('/?modo=lote#configurador')
  const search = page.getByRole('textbox', { name: 'Buscar quadra e lote' })
  await search.scrollIntoViewIfNeeded()
  await expect(page.getByText('Carregando planta do loteamento…')).toBeHidden({ timeout: 15_000 })
  await search.fill(q)
  await page.getByRole('button', { name: 'Ir', exact: true }).click()
}

test('P0 · lote vendido: planilha comercial + estudo recomenda e aplica o melhor projeto no 3D', async ({ page }) => {
  await pickLot(page, 'Quadra 27, lote 05')
  const card = page.getByRole('group', { name: /Terreno na planta real/ })
  await expect(card.getByText('Vendido', { exact: true })).toBeVisible()
  await expect(card.getByText(/É o proprietário\?/)).toBeVisible()

  const advisor = page.getByRole('group', { name: /Estudo de viabilidade/ })
  await expect(advisor.getByText('Recomendado')).toBeVisible()
  const apply = advisor.getByRole('button', { name: 'Ver Equilibrado no 3D' })
  await apply.click()
  await expect(advisor.getByRole('button', { name: 'No 3D' }).first()).toHaveAttribute('aria-pressed', 'true')

  // menos suítes do que o lote comporta → sempre há projeto; muitas → explica a capacidade
  await advisor.getByRole('button', { name: 'Mais suítes' }).click()
  await advisor.getByRole('button', { name: 'Mais suítes' }).click()
  await advisor.getByRole('button', { name: 'Mais suítes' }).click()
  await expect(advisor.getByText(/comporta até \d/).first()).toBeVisible()

  await page.evaluate(() => (window.location.hash = '#contato'))
  await expect(page.locator('#contato form').getByText(/Quadra 27, lote 05 .*vendido/)).toBeVisible()
})

test('P1 · lote disponível exibe o preço de tabela à parte da faixa da casa', async ({ page }) => {
  await pickLot(page, 'Quadra 27, lote 04')
  const card = page.getByRole('group', { name: /Terreno na planta real/ })
  await expect(card.getByText('Disponível', { exact: true })).toBeVisible()
  await expect(card.getByText(/Terreno R\$\s?171\.900/)).toBeVisible()
  await expect(page.locator('#palco-3d').getByText(/\+ terreno R\$ 172 mil \(tabela\)/)).toBeVisible()
})

test('P1 · camada de potencial construtivo classifica os lotes', async ({ page }) => {
  await pickLot(page, 'Quadra 27')
  await page.getByRole('button', { name: 'Potencial construtivo' }).click()
  await expect(page.getByText('5–6 suítes')).toBeVisible({ timeout: 15_000 })
})

test('WCAG 2.2 AA · configurador com lote, planilha e estudo', async ({ page }) => {
  await pickLot(page, 'Quadra 27, lote 04')
  await expect(page.getByText('Recomendado')).toBeVisible()
  await page.waitForTimeout(800)
  const { violations } = await new AxeBuilder({ page })
    .include('#configurador')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .exclude('canvas')
    .analyze()
  const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
})

test('P1 · empreendimento em foco leva à planta de lotes', async ({ page }) => {
  await page.goto('/#bougainville-lotes')
  await page.getByRole('link', { name: /Escolher lote na planta/ }).click()
  await expect(page).toHaveURL(/#configurador/)
  await expect(page.getByRole('tab', { name: /Sob medida no seu lote/ })).toHaveAttribute('aria-selected', 'true')
})

test('P1 · configurador único: linhas por padrão e troca para o lote sem duplicar seção', async ({ page }) => {
  await page.goto('/#configurador')
  await expect(page.locator('section#configurador')).toHaveCount(1)
  await expect(page.getByRole('tab', { name: /Linhas Quadrados e Chalés/ })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('region', { name: 'Atelier de configuração' }).or(page.getByLabel('Atelier de configuração'))).toBeVisible()
  await page.getByRole('tab', { name: /Sob medida no seu lote/ }).click()
  await expect(page).toHaveURL(/modo=lote/)
  await expect(page.getByText('Terreno na planta real do loteamento')).toBeVisible()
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

async function openAltoBellevue(page: Page) {
  await page.goto('/?modo=lote#configurador')
  const toggle = page.getByRole('group', { name: 'Loteamento' }).getByRole('button', { name: /Alto Bellevue/ })
  await toggle.scrollIntoViewIfNeeded()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Carregando planta do loteamento…')).toBeHidden({ timeout: 15_000 })
}

async function searchLot(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Buscar quadra e lote' }).fill(text)
  await page.getByRole('button', { name: 'Ir', exact: true }).click()
}

test('P0 · segundo loteamento: Alto Bellevue com quadras por letra até o formulário', async ({ page }) => {
  await openAltoBellevue(page)
  await expect(page.getByRole('img', { name: /Planta do loteamento Alto Bellevue/ })).toBeVisible()
  await searchLot(page, 'quadra a lote 3')
  await expect(page.getByText('Quadra A · Lote 03')).toBeVisible()
  // estudo de viabilidade roda no lote do condomínio (≈ 14 × 25 m)
  await expect(page.getByRole('group', { name: /Estudo de viabilidade/ }).getByText('Recomendado')).toBeVisible()
  await page.evaluate(() => (window.location.hash = '#contato'))
  await expect(page.locator('#contato form').getByText(/Alto Bellevue, Quadra A, lote 03/)).toBeVisible()
})

test('P0 · pré-reserva: valida, registra no CRM e marca o lote como reservado', async ({ page, reservas }) => {
  await openAltoBellevue(page)
  await searchLot(page, 'B 7')
  const card = page.getByRole('group', { name: /Terreno na planta real/ })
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
  await openAltoBellevue(page)
  await searchLot(page, 'A 5')
  const card = page.getByRole('group', { name: /Terreno na planta real/ })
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
  await expect(page.getByRole('group', { name: 'Loteamento' }).getByRole('button', { name: /Alto Bellevue/ })).toHaveAttribute('aria-pressed', 'true')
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

test('P1 · estúdio por etapas: abas, fachada ao vivo no 3D e resumo com CTA', async ({ page }) => {
  await page.goto('/#palco-3d')
  const tabs = page.getByRole('tablist', { name: 'Etapas do projeto' })
  await tabs.getByRole('tab', { name: 'Fachada' }).click()
  await expect(tabs.getByRole('tab', { name: 'Fachada' })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('tabpanel').getByRole('button', { name: /Zermatt/ }).click()
  await expect(page.locator('#palco-3d').getByText('Zermatt', { exact: true })).toBeVisible()

  await tabs.getByRole('tab', { name: 'Resumo' }).click()
  const panel = page.getByRole('tabpanel')
  await expect(panel.getByText(/Zermatt, madeira/)).toBeVisible()
  await panel.getByRole('button', { name: 'Alterar módulos' }).click()
  await expect(tabs.getByRole('tab', { name: 'Módulos' })).toHaveAttribute('aria-selected', 'true')
  await tabs.getByRole('tab', { name: 'Resumo' }).click()
  await expect(page.getByRole('tabpanel').getByRole('link', { name: /Solicitar estudo técnico/ })).toBeVisible()
})

test('P1 · visualizador 3D: zoom, vistas prontas e tela cheia acessível (Esc devolve o foco)', async ({ page }) => {
  // tela cheia em 1440×900 roda a poucos quadros/s no WebGL por software do CI
  test.slow()
  await page.goto('/#palco-3d')
  const stage = page.locator('#palco-3d')
  await stage.getByRole('button', { name: 'Aproximar câmera' }).click()
  await stage.getByRole('button', { name: 'Afastar câmera' }).click()

  await stage.getByRole('button', { name: 'Ver em tela cheia' }).click()
  const dialog = page.getByRole('dialog', { name: 'Visualização 3D em tela cheia' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Fechar visualização 3D' })).toBeFocused()
  // ocupa a janela inteira, com o investimento ainda visível, e trava a rolagem da página
  const box = await dialog.boundingBox()
  const vp = page.viewportSize()!
  expect(Math.round(box!.width)).toBe(vp.width)
  expect(Math.round(box!.height)).toBe(vp.height)
  await expect(dialog.getByText('Investimento estimado')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden')

  const views = dialog.getByRole('group', { name: 'Vistas da casa' })
  await views.getByRole('button', { name: 'Aérea' }).click()
  await expect(views.getByRole('button', { name: 'Aérea' })).toHaveAttribute('aria-pressed', 'true')
  await views.getByRole('button', { name: 'Fachada' }).click()
  await expect(views.getByRole('button', { name: 'Fachada' })).toHaveAttribute('aria-pressed', 'true')

  // o foco do teclado não escapa para a página atrás do diálogo
  const escaped: number[] = []
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab')
    if (!(await page.evaluate(() => !!document.activeElement?.closest('#palco-3d')))) escaped.push(i)
  }
  expect(escaped).toEqual([])

  const a11y = await new AxeBuilder({ page }).include('#palco-3d').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(a11y.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(stage.getByRole('button', { name: 'Ver em tela cheia' })).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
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
