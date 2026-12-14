import { expect, test } from '@playwright/test'

test('mobile/desktop · sem rolagem horizontal na página', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth])
  expect(scroll).toBeLessThanOrEqual(client)
})

test('configurador · faixa de investimento exibida por inteiro', async ({ page }) => {
  await page.goto('/#configurador')
  const value = page.locator('#configurador dt', { hasText: 'Investimento estimado' }).first().locator('xpath=following-sibling::dd')
  await expect(value).toBeVisible()
  expect(await value.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
})
