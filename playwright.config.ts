import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

// Uses a system Chromium when there is one. Otherwise run `npx playwright install chromium` first.
const local = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium'

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 12_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4188',
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      executablePath: existsSync(local) ? local : undefined,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: { command: 'npm run build && npx vite preview --port 4188 --strictPort --bypass-lock', url: 'http://localhost:4188', reuseExistingServer: !process.env.CI, timeout: 120_000 },
})
