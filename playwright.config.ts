import { defineConfig, devices } from '@playwright/test'

/**
 * Testes e2e no formato de celular (Pixel 7, 412x915, toque).
 * Navegador: o Chromium do Playwright (`pnpm exec playwright install chromium`)
 * ou, com PLAYWRIGHT_CHANNEL=chrome, o Google Chrome instalado no sistema.
 */
const PORT = 3100

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: 0,
  // Folga para a primeira compilação do servidor de dev.
  timeout: 90_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
      },
    },
  ],
  webServer: {
    command: `pnpm exec nuxt dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
