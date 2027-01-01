import { expect, test } from '@playwright/test'
import { signUp } from './sign-up.ts'

test('the header of a page stays at the top, and the menus open above it', async ({ page }) => {
  // Low enough that the page has to scroll.
  await page.setViewportSize({ width: 1440, height: 480 })
  await signUp(page, 'Dana')
  await page.goto('/d/settings')
  await page.waitForLoadState('networkidle')
  const plan = page.getByRole('navigation', { name: 'Your account' }).getByRole('link', { name: 'Plan' })

  await page.getByRole('heading', { name: 'Browsers' }).scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeInViewport({ ratio: 1 })

  const sidebar = page.getByRole('complementary')
  await sidebar.getByRole('button', { name: 'Switch workspace' }).click()
  await sidebar.getByRole('button', { name: 'New workspace' }).click()
  // Playwright clicks only what nothing else covers.
  await sidebar.getByLabel('What’s it called?').click()
  await page.keyboard.press('Escape')

  await plan.click()
  await page.waitForURL('**/d/settings/billing')
})
