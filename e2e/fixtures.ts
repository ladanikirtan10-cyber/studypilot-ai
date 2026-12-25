import { test as base, expect, type Page } from '@playwright/test'

/** Fails any test in which the page logs an error or throws. */
export const test = base.extend<{ quiet: void; app: Page }>({
  quiet: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      page.on('pageerror', (e) => errors.push(e.message))
      await use()
      expect(errors, 'console errors').toEqual([])
    },
    { auto: true },
  ],
  /** A page signed in to the sample account. */
  app: async ({ page }, use) => {
    await page.goto('/signin')
    await page.getByRole('button', { name: 'Use the sample account' }).click()
    await expect(page.getByRole('heading', { name: /Ready to learn something new/ })).toBeVisible()
    await use(page)
  },
})
export { expect }

/** 3D scenes are software-rendered in CI, so tests that do not need them use the stills. */
export const stillScenes = (page: Page) =>
  page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : (get as (...a: unknown[]) => unknown).call(this, type, ...rest)
    } as typeof get
  })

export const APP_ROUTES = ['/app', '/app/tutor', '/app/library', '/app/notes', '/app/quiz', '/app/planner', '/app/analytics', '/app/agent', '/app/settings', '/app/settings/security', '/app/settings/ai', '/app/settings/notifications', '/app/settings/appearance', '/app/settings/language', '/app/settings/data']
export const PUBLIC_ROUTES = ['/', '/signin', '/signup', '/privacy', '/no-such-page']
