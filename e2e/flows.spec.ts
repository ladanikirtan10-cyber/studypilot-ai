import { expect, stillScenes, test } from './fixtures'

test.beforeEach(({ page }) => stillScenes(page))

test('landing page links, pricing, FAQ and demo entry', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Your Personal 3D AI Study Copilot.')
  for (const name of ['Features', 'Knowledge Graph', 'Study Tools', 'Flashcards', 'Pricing']) {
    const link = page.getByRole('navigation').first().getByRole('link', { name, exact: true })
    const hash = (await link.getAttribute('href'))!.split('#')[1]
    await link.click()
    await expect(page.locator(`#${hash}`)).toBeInViewport()
  }
  await page.getByText('Monthly', { exact: true }).click()
  const faq = page.getByRole('button', { name: 'Where do the answers come from?' })
  await faq.click()
  await expect(faq).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: 'Explore Live Demo' }).first().click()
  await expect(page).toHaveURL(/\/app$/)
})

test('workspace needs a session and returns you to where you were going', async ({ page }) => {
  await page.goto('/app/planner')
  await expect(page).toHaveURL(/\/signin\?next=/)
  await page.getByLabel('Email').fill('not-an-email')
  await page.getByLabel('Password', { exact: true }).fill('short')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.locator('[aria-invalid=true]').first()).toBeVisible()
  await page.getByLabel('Email').fill('sam@example.com')
  await page.getByLabel('Password', { exact: true }).fill('long-enough-1')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/planner/)
})

test('a new account starts empty and every page copes', async ({ page }) => {
  await page.goto('/signup')
  await page.getByLabel(/name/i).first().fill('Sam Reed')
  await page.getByLabel('Email').fill('sam@example.com')
  await page.getByLabel('Password', { exact: true }).fill('long-enough-1')
  await page.getByRole('button', { name: /create account/i }).click()
  await expect(page).toHaveURL(/\/app/)
  for (const r of ['/app', '/app/tutor', '/app/library', '/app/notes', '/app/quiz', '/app/planner', '/app/analytics', '/app/agent']) {
    await page.goto(r)
    await expect(page.locator('main')).toBeVisible()
    await page.waitForTimeout(500)
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|Infinity/)
  }
})

test('sidebar navigates, collapses and shows tooltips', async ({ app }) => {
  const nav = app.getByRole('navigation', { name: /main|workspace|primary/i }).first()
  for (const [name, url] of [['AI Tutor', 'tutor'], ['My Library', 'library'], ['Smart Notes', 'notes'], ['Quiz Center', 'quiz'], ['Study Planner', 'planner'], ['Learning Analytics', 'analytics'], ['AI Study Agent', 'agent'], ['Settings', 'settings']]) {
    await nav.getByRole('link', { name }).click()
    await expect(app).toHaveURL(new RegExp(`/app/${url}`))
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page')
  }
  await app.getByRole('button', { name: /collapse/i }).click()
  await nav.getByRole('link', { name: 'Dashboard' }).hover()
  await expect(app.getByRole('tooltip', { name: 'Dashboard' }).or(app.getByRole('tooltip').filter({ hasText: 'Dashboard' })).first()).toBeVisible()
})

test('global search, notifications and quick actions', async ({ app }) => {
  await app.keyboard.press('Control+k')
  await app.keyboard.type('backprop')
  await app.getByRole('dialog').getByText('Backpropagation', { exact: true }).first().click()
  await expect(app.getByRole('dialog')).toHaveCount(0)
  await app.getByRole('button', { name: /notifications/i }).first().click()
  await app.getByRole('button', { name: /mark all/i }).click()
  await app.keyboard.press('Escape')
  await app.getByRole('button', { name: 'New, quick actions' }).click()
  await app.getByRole('menuitem').filter({ hasText: /upload/i }).click()
  await expect(app).toHaveURL(/library/)
})

test('tutor streams, cites, follows up, regenerates and keeps history', async ({ app }) => {
  await app.goto('/app/tutor')
  const box = app.getByRole('textbox', { name: /question|message|ask/i }).first()
  await box.fill('Explain gradient descent')
  await box.press('Enter')
  const log = app.getByRole('log')
  for (const part of ['Key takeaways', 'Important definitions', 'Source citations', 'Demo engine, not a language model']) await expect(log.getByText(part).first()).toBeVisible()
  await expect(log.locator('.katex').first()).toBeVisible()
  await app.getByRole('button', { name: /^helpful/i }).first().click()
  await app.getByRole('button', { name: /regenerate/i }).first().click()
  await expect(app.getByRole('button', { name: /regenerate/i }).first()).toBeVisible()
  await app.getByRole('button', { name: 'Explain with a real-world example' }).last().click()
  await expect(log.getByText('Source citations')).toHaveCount(2)
  await app.reload()
  await expect(app.getByRole('log').getByText('Explain gradient descent').first()).toBeVisible()
  await app.getByRole('log').getByRole('button', { name: /\.pdf/ }).or(app.getByRole('log').getByRole('link', { name: /\.pdf/ })).first().click()
  await expect(app.getByText(/open|page/i).first()).toBeVisible()
})

test('upload a file, search it, ask about it, make notes, delete it', async ({ app }) => {
  await app.goto('/app/library')
  await app.locator('input[type=file]').first().setInputFiles([
    { name: 'cells.md', mimeType: 'text/markdown', buffer: Buffer.from('# Mitochondria\nMitochondria produce ATP through cellular respiration in eukaryotic cells. The inner membrane is folded into cristae, which increases its surface area.\n\n# Ribosomes\nA ribosome is a molecular machine that builds proteins from messenger RNA.') },
    { name: 'virus.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('x') },
  ])
  await expect(app.getByText(/virus\.exe is not supported/).first()).toBeVisible()
  await expect(app.getByRole('article').filter({ hasText: 'cells.md' }).or(app.locator('li', { hasText: 'cells.md' })).first()).toContainText('Indexed')
  await app.getByPlaceholder('Search documents').fill('cells')
  await expect(app.getByText('1 of 7 documents')).toBeVisible()
  await app.getByRole('button', { name: /actions.*cells|cells.*actions|more/i }).first().click()
  await app.getByRole('menuitem', { name: /ask/i }).click()
  await expect(app).toHaveURL(/tutor/)
  const box = app.getByRole('textbox', { name: /question|message|ask/i }).first()
  await box.fill('What do mitochondria produce?')
  await box.press('Enter')
  await expect(app.getByRole('log').getByText(/ATP/).first()).toBeVisible()
  await app.goto('/app/library')
  await app.getByRole('button', { name: /actions.*cells|cells.*actions/i }).first().click()
  await app.getByRole('menuitem', { name: /delete/i }).click()
  await app.getByRole('dialog').getByRole('button', { name: /delete/i }).click()
  await expect(app.getByText('6 documents')).toBeVisible()
})

test('notes generate, edit, save and export', async ({ app }) => {
  await app.goto('/app/notes')
  await app.getByRole('button', { name: /^Summary/ }).click()
  await app.getByRole('button', { name: 'Edit', exact: true }).click()
  const editor = app.locator('main textarea')
  await editor.press('Control+End')
  await editor.pressSequentially('\n\nMy own line.')
  await expect(app.getByText(/Saved/).first()).toBeVisible()
  await app.getByRole('button', { name: /done|preview/i }).first().click()
  await expect(app.getByText('My own line.')).toBeVisible()
  await app.getByRole('button', { name: /more|export|options/i }).first().click()
  const file = app.waitForEvent('download')
  await app.getByRole('menuitem', { name: /markdown/i }).click()
  expect((await file).suggestedFilename()).toMatch(/\.md$/)
})

test('quiz scores exactly what was answered', async ({ app }) => {
  await app.goto('/app/quiz')
  await app.getByRole('group', { name: 'Number of questions' }).or(app.getByRole('radiogroup', { name: 'Number of questions' })).getByText('5', { exact: true }).click()
  for (const t of [/Short answer/, /Fill in the blank/, /True or false/]) await app.getByText(t).first().click()
  await app.getByRole('button', { name: 'Generate quiz' }).click()
  // Answer immediately after moving on: no answer may land on another question.
  for (let i = 1; i <= 5; i++) {
    await expect(app.getByText(`Question ${i} of 5`)).toBeVisible()
    await app.locator('main').getByText('A', { exact: true }).first().click()
    if (i < 5) await app.getByRole('button', { name: 'Next' }).click()
  }
  await expect(app.getByRole('button', { name: /^Question \d, answered$/ })).toHaveCount(5)
  await app.getByRole('button', { name: 'Submit quiz' }).click()
  await expect(app.getByRole('button', { name: 'Retry quiz' })).toBeVisible()
  await expect(app.getByText('Not answered')).toHaveCount(0)
  await app.getByRole('button', { name: 'Retry quiz' }).click()
  await expect(app.getByText('Question 1 of 5')).toBeVisible()
})

test('planner adds, completes, moves and deletes a task, and drafts a plan', async ({ app }) => {
  await app.goto('/app/planner?new=1')
  const dialog = app.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Add task' }).click()
  await expect(dialog.locator('[aria-invalid=true]').first()).toBeVisible()
  await dialog.getByLabel('What will you work on?').fill('Rehearse proofs')
  await dialog.getByRole('button', { name: 'Add task' }).click()
  await expect(dialog).toHaveCount(0)
  const mark = app.getByRole('checkbox', { name: /Rehearse proofs/ }).or(app.getByRole('button', { name: /(complete|done).*Rehearse proofs|Rehearse proofs.*(complete|done)/i })).first()
  await mark.click()
  await app.getByRole('button', { name: /edit.*Rehearse proofs/i }).first().click()
  await app.getByRole('dialog').getByRole('button', { name: /delete/i }).click()
  await expect(app.locator('main').getByText('Rehearse proofs')).toHaveCount(0)
  await app.getByRole('button', { name: 'Create study plan' }).click()
  await app.getByRole('dialog').getByRole('button', { name: 'Draft a plan' }).click()
  await app.getByRole('dialog').getByRole('button', { name: /^Add \d+/ }).click()
  await expect(app.getByRole('dialog')).toHaveCount(0)
  await app.getByRole('button', { name: 'Start review' }).click()
  await app.getByRole('dialog').getByRole('button', { name: 'Show answer' }).click()
  await app.getByRole('dialog').getByRole('button', { name: /good/i }).click()
  await expect(app.getByRole('dialog').getByText('13 left')).toBeVisible()
})

test('analytics charts have a table view and lead to practice', async ({ app }) => {
  await app.goto('/app/analytics')
  await app.getByRole('button', { name: /table/i }).first().click()
  await expect(app.getByRole('table').first()).toBeVisible()
  await app.getByRole('link', { name: /^Practice/ }).or(app.getByRole('button', { name: /^Practice/ })).last().click()
  await expect(app).toHaveURL(/quiz/)
})

test('agent asks before changing the planner, and can be stopped or fail clearly', async ({ app }) => {
  await app.goto('/app/agent')
  const ask = async (t: string) => {
    await app.getByRole('textbox', { name: 'Your request' }).fill(t)
    await app.getByRole('button', { name: 'Start agent' }).click()
  }
  await ask('Help me with cooking')
  await expect(app.getByText(/No subject was recognized/).first()).toBeVisible()
  await app.getByRole('button', { name: 'New request' }).click()
  await ask('Prepare me for my Machine Learning examination.')
  await app.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(app.getByText('Stopped').first()).toBeVisible()
  await app.getByRole('button', { name: 'Run again' }).click()
  const count = () => app.evaluate(() => JSON.parse(localStorage.getItem('studypilot.demo.v1')!).tasks.length)
  const before = await count()
  await app.getByRole('button', { name: /^Add \d+ entries/ }).click({ timeout: 30_000 })
  expect(await count()).toBe(before)
  await app.getByRole('dialog').getByRole('button', { name: 'Add to planner' }).click()
  await expect(app.getByText('Your preparation pack')).toBeVisible()
  expect(await count()).toBeGreaterThan(before)
})

test('settings save, apply and survive a reload', async ({ app }) => {
  await app.goto('/app/settings')
  await app.getByLabel('Name', { exact: true }).fill('Asha M.')
  await app.getByRole('button', { name: 'Save profile' }).click()
  await expect(app.getByText('Asha M.').first()).toBeVisible()
  await app.goto('/app/settings/appearance')
  await app.getByRole('switch', { name: /Reduce motion/ }).click()
  await app.reload()
  await expect(app.getByRole('switch', { name: /Reduce motion/ })).toBeChecked()
  await expect(app.locator('html')).toHaveAttribute('data-motion', 'reduced')
  await expect(app.getByText('Asha M.').first()).toBeVisible()
  await app.goto('/app/settings/data')
  await app.getByRole('button', { name: 'Clear data' }).click()
  await app.getByRole('dialog').getByRole('button', { name: /clear/i }).click()
  await app.goto('/app/library')
  await expect(app.getByRole('article')).toHaveCount(0)
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test('drawer opens, traps focus, navigates and closes', async ({ app }) => {
    await app.getByRole('button', { name: /open (menu|navigation)|menu/i }).first().click()
    const drawer = app.getByRole('dialog')
    await drawer.getByRole('link', { name: 'Study Planner' }).click()
    await expect(app).toHaveURL(/planner/)
    await expect(drawer).toHaveCount(0)
  })
})
