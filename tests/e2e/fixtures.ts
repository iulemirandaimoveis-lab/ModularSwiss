import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test as base } from '@playwright/test'

/** URL da planilha usada no build de teste (playwright.config.ts → webServer.env) */
export const INVENTORY_URL = 'https://planilha.test/bougainville.csv'
const csv = readFileSync(resolve(process.cwd(), 'tests/fixtures/inventario-bougainville.csv'), 'utf8')

/** Toda página de teste recebe a planilha comercial fictícia, sem rede externa. */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.route(INVENTORY_URL, (route) => route.fulfill({ status: 200, contentType: 'text/csv; charset=utf-8', body: csv, headers: { 'access-control-allow-origin': '*' } }))
    await provide(page)
  },
})
export { expect } from '@playwright/test'
