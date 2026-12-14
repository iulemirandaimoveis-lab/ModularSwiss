import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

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
  await page.goto('/#configurador')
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

test('P1 · empreendimento em foco leva à planta de lotes', async ({ page }) => {
  await page.goto('/#bougainville-lotes')
  await page.getByRole('link', { name: /Escolher lote na planta/ }).click()
  await expect(page).toHaveURL(/#configurador/)
})

test('P1 · lote inexistente gera mensagem clara (prevenção de erro)', async ({ page }) => {
  await page.goto('/#configurador')
  const search = page.getByRole('textbox', { name: 'Buscar quadra e lote' })
  await search.scrollIntoViewIfNeeded()
  await expect(page.getByText('Carregando planta do loteamento…')).toBeHidden({ timeout: 15_000 })
  await search.fill('Quadra 27, lote 999')
  await page.getByRole('button', { name: 'Ir', exact: true }).click()
  await expect(page.getByText(/Lote 999 da quadra 27 não encontrado/)).toBeVisible()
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
