import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
    // permite apontar para um Chromium já instalado (ex.: ambientes sem `playwright install`)
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    // tablet na horizontal: o aparelho usado para apresentar ao cliente
    { name: 'tablet', use: { ...devices['Galaxy Tab S4 landscape'], viewport: { width: 1180, height: 820 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    // planilha comercial fictícia e API de pré-reservas (interceptadas em tests/e2e/fixtures.ts)
    env: { VITE_INVENTORY_BOUGAINVILLE: 'https://planilha.test/bougainville.csv', VITE_RESERVAS: '1' },
    timeout: 120_000,
  },
})
