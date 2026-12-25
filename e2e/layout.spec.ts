import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { APP_ROUTES, expect, PUBLIC_ROUTES, stillScenes, test } from './fixtures'

const settle = async (page: Page) => {
  await expect(page.locator('h1:visible, h2:visible').first()).toBeVisible()
  await expect(page.locator('[aria-busy=true]')).toHaveCount(0)
  await page.waitForTimeout(500)
}
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

for (const [name, width, height] of [['mobile', 360, 740], ['tablet', 820, 1100], ['laptop', 1280, 800], ['desktop', 1680, 1000]] as const)
  test.describe(name, () => {
    test.use({ viewport: { width, height } })
    test.beforeEach(({ page }) => stillScenes(page))
    test('public pages fit', async ({ page }) => {
      for (const r of PUBLIC_ROUTES) {
        await page.goto(r)
        await settle(page)
        expect(await overflow(page), r).toBeLessThanOrEqual(0)
      }
    })
    test('workspace pages fit', async ({ app }) => {
      for (const r of APP_ROUTES) {
        await app.goto(r)
        await settle(app)
        expect(await overflow(app), r).toBeLessThanOrEqual(0)
      }
    })
  })

for (const [name, width] of [['desktop', 1440], ['mobile', 390]] as const)
  test.describe(`accessibility, ${name}`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' } as never)
    test.beforeEach(({ page }) => stillScenes(page))
    const scan = async (page: Page, where: string) => {
      const { violations } = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      expect.soft(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`), where).toEqual([])
    }
    test('public pages', async ({ page }) => {
      for (const r of PUBLIC_ROUTES) {
        await page.goto(r)
        await settle(page)
        await scan(page, r)
      }
    })
    test('workspace pages', async ({ app }) => {
      for (const r of [...APP_ROUTES, '/app/planner?new=1', '/app/planner?plan=1', '/app/planner?review=1']) {
        await app.goto(r)
        await settle(app)
        await scan(app, r)
      }
    })
  })
