import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test as base } from '@playwright/test'

/** URL da planilha usada no build de teste (playwright.config.ts → webServer.env) */
export const INVENTORY_URL = 'https://planilha.test/bougainville.csv'
const csv = readFileSync(resolve(process.cwd(), 'tests/fixtures/inventario-bougainville.csv'), 'utf8')

/** lote que simula a corrida: outra pessoa pré-reservou segundos antes (409) */
export const CONFLICT_LOT = 'A-05'

type Reserva = { dev: string; q: string; ns: number[]; name: string; email: string; phone: string; consent: boolean }

/**
 * Toda página de teste recebe a planilha comercial fictícia e uma API de pré-reservas em memória
 * (o `vite preview` não executa as Vercel Functions; o servidor real é coberto em server/__tests__).
 */
export const test = base.extend<{ reservas: Reserva[] }>({
  // eslint-disable-next-line no-empty-pattern -- o Playwright exige o padrão de desestruturação nas fixtures
  reservas: async ({}, provide) => provide([]),
  page: async ({ page, reservas }, provide) => {
    await page.route(INVENTORY_URL, (route) => route.fulfill({ status: 200, contentType: 'text/csv; charset=utf-8', body: csv, headers: { 'access-control-allow-origin': '*' } }))
    await page.route('**/api/reservas**', async (route) => {
      const req = route.request()
      if (req.method() === 'GET') {
        const dev = new URL(req.url()).searchParams.get('dev')
        const until = new Date(Date.now() + 48 * 3600_000).toISOString()
        const ids = reservas.filter((r) => r.dev === dev).flatMap((r) => r.ns.map((n) => `${r.q}-${String(n).padStart(2, '0')}`))
        return route.fulfill({ json: { dev, ttlHours: 48, reservations: ids.map((id) => ({ id, until })) } })
      }
      const b = req.postDataJSON() as Reserva
      const ids = b.ns.map((n) => `${b.q}-${String(n).padStart(2, '0')}`)
      if (ids.includes(CONFLICT_LOT)) {
        return route.fulfill({ status: 409, json: { error: 'Um dos lotes acabou de ser pré-reservado por outra pessoa.', code: 'reservado' } })
      }
      reservas.push(b)
      return route.fulfill({ status: 201, json: { protocol: 'MS-TESTE123', until: new Date(Date.now() + 48 * 3600_000).toISOString(), ids, ttlHours: 48 } })
    })
    await provide(page)
  },
})
export { expect } from '@playwright/test'
