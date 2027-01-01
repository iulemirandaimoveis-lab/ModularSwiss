import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

test.use({ reducedMotion: 'reduce' })

const CHAPTERS = ['Abertura', 'Onde construir', 'Terreno', 'Projetos', 'A casa', 'Como é feita', 'Investimento', 'Próximo passo']
const chapter = (page: Page, name: string) => page.getByRole('main', { name, exact: true })
const next = (page: Page) => page.getByRole('button', { name: 'Avançar' })

async function blocking(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).exclude('canvas').analyze()
  return violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)
}

/** deslize de um dedo, de (x, y) até (x + dx, y), sobre o elemento que estiver no ponto inicial */
async function swipe(page: Page, x: number, y: number, dx: number) {
  await page.evaluate(([x, y, dx]) => {
    const el = document.elementFromPoint(x, y)!
    const at = (cx: number) => new Touch({ identifier: 1, target: el, clientX: cx, clientY: y })
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [at(x)], changedTouches: [at(x)] }))
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [at(x + dx)] }))
  }, [x, y, dx])
}

test('P0 · Apresentar: abre pelo hero, percorre os 8 capítulos e volta ao mesmo ponto da home', async ({ page }) => {
  test.slow()
  await page.goto('/')
  await page.locator('#top').getByRole('button', { name: 'Apresentar' }).click()
  await expect(page).toHaveURL(/apresentar=abertura/)
  for (const [i, name] of CHAPTERS.entries()) {
    await expect(chapter(page, name)).toBeVisible()
    // nada vaza para os lados em nenhum capítulo
    expect(await chapter(page, name).evaluate((e) => e.scrollWidth - e.clientWidth), name).toBeLessThanOrEqual(1)
    if (i < CHAPTERS.length - 1) await next(page).click()
  }
  await expect(page.getByRole('button', { name: 'Enviar estudo pelo WhatsApp' })).toBeVisible()
  await page.getByRole('button', { name: 'Concluir' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page).not.toHaveURL(/apresentar=/)
})

test('P0 · Apresentar: sair devolve a posição de rolagem e mantém a casa escolhida', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => window.scrollTo({ top: 2400, behavior: 'instant' }))
  await page.waitForTimeout(600)
  const y = await page.evaluate(() => window.scrollY)
  await page.locator('header').getByRole('button', { name: 'Apresentar' }).click()
  await page.getByRole('button', { name: /abrir a lista de capítulos/ }).click()
  await page.getByRole('button', { name: '4 Projetos' }).click()
  await page.getByRole('button', { name: /Residência Dupla/ }).click()
  await page.getByRole('button', { name: 'Sair da apresentação' }).click()
  await expect.poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - y), { timeout: 5000 }).toBeLessThan(60)
  const card = page.getByLabel('Atelier de configuração').getByRole('button', { name: /^Residência Dupla/ })
  await expect(card).toHaveAttribute('aria-pressed', 'true')
})

test('P0 · Apresentar: deslizar troca de capítulo, mas não sobre o 3D', async ({ page }) => {
  await page.goto('/?apresentar=como')
  await expect(chapter(page, 'Como é feita')).toBeVisible()
  const stage = await page.locator('[data-no-swipe]').boundingBox()
  await swipe(page, stage!.x + stage!.width / 2, stage!.y + stage!.height / 2, -220)
  await page.waitForTimeout(200)
  await expect(chapter(page, 'Como é feita')).toBeVisible()
  const text = await page.getByRole('heading', { name: /Pronta em/ }).boundingBox()
  await swipe(page, text!.x + 20, text!.y + 10, -220)
  await expect(chapter(page, 'Investimento')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(chapter(page, 'Como é feita')).toBeVisible()
})

test('P0 · Apresentar: "Nova apresentação" apaga os dados do cliente anterior (LGPD)', async ({ page }) => {
  await page.goto('/?planta=proprio&apresentar=terreno')
  await page.getByLabel(/^Frente/).fill('12')
  await page.getByLabel(/^Fundos/).fill('12')
  await page.getByLabel(/^Lateral esquerda/).fill('30')
  await page.getByLabel(/^Lateral direita/).fill('30')
  await page.getByLabel('Cidade e estado').fill('Gravatá, PE')
  await page.getByRole('button', { name: 'Usar este terreno' }).click()
  // o terreno confirmado leva direto às casas calculadas nele
  await expect(chapter(page, 'Projetos')).toBeVisible()
  await page.getByRole('button', { name: 'Nova apresentação' }).click()
  await page.getByRole('button', { name: 'Apagar tudo' }).click()
  await expect(chapter(page, 'Abertura')).toBeVisible()
  expect(page.url()).not.toMatch(/Gravat|chale=|planta=proprio/)
  await page.goto('/?planta=proprio&apresentar=terreno')
  await expect(page.getByLabel('Cidade e estado')).toHaveValue('')
  await page.goto('/#contato')
  await expect(page.locator('#contato form').getByText(/Gravatá/)).toHaveCount(0)
})

test('P1 · Apresentar: alvos de toque com pelo menos 48 px na barra, no topo e no palco', async ({ page }) => {
  await page.goto('/?apresentar=projetos')
  await expect(chapter(page, 'Projetos')).toBeVisible()
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-presentation] > header button, [data-presentation] > footer button')]
      .map((b) => ({ t: b.textContent, r: b.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.width < 48 || r.height < 48))
      .map(({ t }) => t),
  )
  expect(small).toEqual([])
})

test('WCAG 2.2 AA · todos os capítulos da apresentação', async ({ page }) => {
  test.slow()
  for (const id of ['abertura', 'onde', 'terreno', 'projetos', 'casa', 'como', 'investimento', 'proximo']) {
    await page.goto(`/?apresentar=${id}`)
    await expect(page.locator('[data-presentation]')).toBeVisible()
    await page.waitForTimeout(600)
    expect(await blocking(page), id).toEqual([])
  }
})

test('P1 · links antigos de incorporadores e Host OS levam às páginas novas', async ({ page }) => {
  await page.goto('/#investidores')
  await expect(page).toHaveURL(/\/incorporadores\/$/)
  await page.goto('/#gestao')
  await expect(page).toHaveURL(/\/host\/$/)
})

for (const [path, profile] of [['/incorporadores/', 'Incorporação'], ['/host/', 'Renda com Host OS']] as const) {
  test(`P1 · ${path}: perfil já escolhido, menu volta à home e acessível`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('#contato').getByRole('button', { name: profile, exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('footer').getByRole('link', { name: 'Configurador' })).toHaveAttribute('href', '/#configurador')
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 40))
      }
    })
    await page.waitForTimeout(1500)
    expect(await blocking(page)).toEqual([])
    expect(errors).toEqual([])
  })
}
