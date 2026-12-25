import { expect, test } from './fixtures'

test('hero renders in WebGL and stops when off screen', async ({ page }) => {
  await page.goto('/')
  const canvas = page.locator('canvas').first()
  await expect(canvas).toBeVisible()
  await page.waitForTimeout(2500)
  const a = await canvas.screenshot()
  await page.waitForTimeout(700)
  expect((await canvas.screenshot()).equals(a), 'hero moves').toBe(false)
})

test('reduced motion holds the scene still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const canvas = page.locator('canvas').first()
  await expect(canvas).toBeVisible()
  await page.waitForTimeout(3500)
  const a = await canvas.screenshot()
  await page.waitForTimeout(700)
  expect((await canvas.screenshot()).equals(a), 'hero is still').toBe(true)
})

test('every concept on the map has a visible label inside the frame', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#knowledge-graph')
    const map = page.getByRole('group', { name: /Knowledge graph/ })
    await map.scrollIntoViewIfNeeded()
    const labels = map.getByRole('button')
    await expect(labels).toHaveCount(12)
    await expect(labels.first()).toBeVisible()
    await page.waitForTimeout(1500)
    const frame = (await map.boundingBox())!
    const boxes = await Promise.all((await labels.all()).map(async (l) => (await l.boundingBox())!))
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(frame.x)
      expect(b.x + b.width).toBeLessThanOrEqual(frame.x + frame.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(frame.y + frame.height + 1)
    }
    await labels.filter({ hasText: 'Decision trees' }).click()
    await expect(page.locator('#knowledge-graph').getByRole('heading', { name: 'Decision trees' })).toBeVisible()
  }
})
