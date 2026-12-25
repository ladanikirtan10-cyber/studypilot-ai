// Captures docs/screenshots from a running build:
//   npm run build && npx vite preview --port 4199
//   node scripts/screenshots.mjs [http://localhost:4199]
import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:4199'
const out = fileURLToPath(new URL('../docs/screenshots/', import.meta.url))
mkdirSync(out, { recursive: true })
const local = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath: existsSync(local) ? local : undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

const open = async (width, height) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(60_000)
  return page
}
const shot = async (page, name, wait = 2000) => {
  await page.waitForTimeout(wait)
  await page.screenshot({ path: `${out}${name}.jpg`, type: 'jpeg', quality: 86 })
  console.log(name)
}
const signIn = async (page) => {
  await page.goto(`${base}/signin`)
  await page.getByRole('button', { name: 'Use the sample account' }).click()
  await page.waitForURL('**/app')
}

const page = await open(1440, 900)
await page.goto(base)
await shot(page, '01-landing', 9000)
await page.evaluate(() => document.querySelector('#knowledge-graph').scrollIntoView({ behavior: 'instant' }))
await shot(page, '02-knowledge-graph', 8000)

await signIn(page)
await shot(page, '03-dashboard', 8000)

await page.goto(`${base}/app/tutor`)
await page.locator('main textarea').fill('Explain gradient descent')
await page.locator('main textarea').press('Enter')
await page.getByRole('log').getByText('Source citations').first().waitFor()
await page.getByRole('log').evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }))
await shot(page, '04-ai-tutor')

await page.goto(`${base}/app/library`)
await shot(page, '05-library')

await page.goto(`${base}/app/notes`)
await page.getByRole('button', { name: /^Detailed notes/ }).click()
await shot(page, '06-smart-notes', 5000)

await page.goto(`${base}/app/quiz`)
await page.getByRole('button', { name: 'Generate quiz' }).click()
await page.getByText('Question 1 of 10').waitFor()
await shot(page, '07-quiz')

await page.goto(`${base}/app/planner`)
await shot(page, '08-study-planner')

await page.goto(`${base}/app/analytics`)
await shot(page, '09-analytics', 5000)

await page.goto(`${base}/app/agent`)
await page.getByRole('textbox', { name: 'Your request' }).fill('Prepare me for my Machine Learning examination.')
await page.getByRole('button', { name: 'Start agent' }).click()
await page.getByRole('button', { name: /^Add \d+ entries/ }).waitFor()
await shot(page, '10-study-agent')

await page.goto(`${base}/app/settings`)
await shot(page, '11-settings')
await page.close()

const phone = await open(390, 844)
await phone.goto(base)
await shot(phone, '12-phone-landing', 8000)
await signIn(phone)
await shot(phone, '13-phone-dashboard', 3000)
await browser.close()
