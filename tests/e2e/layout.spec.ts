import { expect, test } from './fixtures'

test('mobile/desktop · sem rolagem horizontal na página', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  // percorre a página: conteúdo montado sob demanda também não pode alargar o layout
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 30))
    }
  })
  const [scroll, client, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, window.innerWidth])
  expect(scroll).toBeLessThanOrEqual(client)
  // no celular um elemento vazado amplia a viewport de layout (innerWidth) mesmo com overflow-x oculto
  expect(inner).toBeLessThanOrEqual(client + 20)
})

test('configurador · faixa de investimento exibida por inteiro', async ({ page }) => {
  await page.goto('/#configurador')
  const atelier = page.getByLabel('Atelier de configuração')
  await atelier.scrollIntoViewIfNeeded()
  const value = atelier.getByText('Investimento estimado', { exact: true }).locator('xpath=following-sibling::span')
  await expect(value).toBeVisible()
  expect(await value.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
})

/** luminância relativa (WCAG) de uma cor rgb()/rgba() computada */
const luminance = (rgb: string) => {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map((v) => {
    const c = Number(v) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

test.describe('menu mobile', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 1024, 'o menu de tela cheia só existe abaixo de 1024 px')

  for (const y of [0, 1600]) {
    test(`logo e botão fechar claros sobre o menu escuro (scroll ${y})`, async ({ page }) => {
      await page.goto('/')
      await page.waitForLoadState('networkidle')
      await page.evaluate((v) => window.scrollTo(0, v), y)
      await page.waitForTimeout(300)
      await page.evaluate(() => window.scrollTo(0, window.scrollY - 40)) // header volta a aparecer
      await page.getByRole('button', { name: 'Abrir menu' }).click()
      await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
      await page.waitForTimeout(700)

      const header = page.locator('header')
      const wordmark = header.getByText('MODULAR', { exact: true })
      const close = page.getByRole('button', { name: 'Fechar menu' })
      // texto do logo e ícone do botão precisam ser claros (fundo do menu é #1A1D1F)
      expect(luminance(await wordmark.evaluate((e) => getComputedStyle(e).color))).toBeGreaterThan(0.6)
      expect(luminance(await close.evaluate((e) => getComputedStyle(e).color))).toBeGreaterThan(0.6)
      // header não pode manter o véu claro por cima do menu
      const bg = await header.evaluate((e) => getComputedStyle(e).backgroundColor)
      expect(bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent').toBe(true)
    })
  }

  test('link do menu fecha o overlay e leva à seção', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const dialog = page.getByRole('dialog', { name: 'Menu' })
    await dialog.getByRole('link', { name: /^FAQ/ }).click()
    await expect(dialog).toBeHidden()
    await expect
      .poll(() => page.evaluate(() => Math.abs(document.querySelector('#faq')!.getBoundingClientRect().top - 72)), { timeout: 5000 })
      .toBeLessThan(40)
  })

  test('Esc fecha o menu e devolve o foco ao botão', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeFocused()
  })

  test('CTA do menu cabe na tela em aparelhos baixos', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const dialog = page.getByRole('dialog', { name: 'Menu' })
    const cta = dialog.getByRole('link', { name: /Solicitar estudo técnico/ })
    await cta.scrollIntoViewIfNeeded()
    await expect(cta).toBeInViewport()
  })
})
