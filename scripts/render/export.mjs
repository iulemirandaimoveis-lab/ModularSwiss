// Exporta as casas para GLB: node scripts/render/export.mjs <pasta> [modelo...]
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const [dir = 'render-out', ...only] = process.argv.slice(2)
const models = only.length ? only : ['refugio', 'ampliado', 'resort', 'q-padrao', 'q-dupla', 'q-esquina']
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'warn' })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  for (const m of models) {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.error(m, String(e)))
    await page.goto(`http://localhost:5199/scripts/render/export.html?modelo=${m}`)
    await page.waitForFunction(() => 'exportar' in window, null, { timeout: 60_000 })
    await page.waitForTimeout(2500) // montagem concluída
    const { glb, layout } = await page.evaluate(() => window.exportar())
    await writeFile(`${dir}/${m}.glb`, Buffer.from(glb, 'base64'))
    await writeFile(`${dir}/${m}.json`, JSON.stringify(layout))
    console.log(m, `${(glb.length * 0.75 / 1e6).toFixed(1)} MB`)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
