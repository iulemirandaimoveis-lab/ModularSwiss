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

test('P0 · mapa de lotes: tipologia → lote → interesse chega ao formulário', async ({ page }) => {
  await page.goto('/#bougainville-lotes')
  const map = page.locator('#bougainville-lotes')
  await map.getByRole('button', { name: 'Dupla', exact: true }).click()
  await map.getByRole('button', { name: /^Lote A-15,/ }).click()
  await expect(map.getByRole('heading', { name: 'Lote A-15' })).toBeVisible()
  await expect(map.getByText(/Lotes A-15 a A-16/)).toBeVisible()

  // estado compartilhável por URL
  await expect(page).toHaveURL(/empreendimento=bougainville/)
  await expect(page).toHaveURL(/tipologia=dupla/)
  await expect(page).toHaveURL(/lote=A-15/)

  await map.getByRole('link', { name: /Tenho interesse/ }).click()
  const form = page.locator('#contato form')
  await expect(form.getByText('Bougainville · Lotes A-15 a A-16 · Residência Dupla')).toBeVisible()
  await expect(form.locator('select[name="development"]')).toHaveValue('bougainville')
})

test('P1 · link compartilhado restaura a seleção do mapa', async ({ page }) => {
  await page.goto('/?empreendimento=bougainville&tipologia=esquina&lote=A-20#bougainville-lotes')
  const map = page.locator('#bougainville-lotes')
  await expect(map.getByRole('heading', { name: 'Lote A-20' })).toBeVisible()
  await expect(map.getByText(/Lotes A-17 a A-20/)).toBeVisible()
})

test('P1 · mapa operável por teclado', async ({ page }) => {
  await page.goto('/#bougainville-lotes')
  const lot = page.locator('#bougainville-lotes').getByRole('button', { name: /^Lote A-03,/ })
  await lot.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#bougainville-lotes').getByRole('heading', { name: 'Lote A-03' })).toBeVisible()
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
