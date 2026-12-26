import { expect, test } from '@playwright/test'
import { signUp } from './sign-up.ts'

test('the menus in the sidebar open in full and leave the sidebar in place', async ({ page }) => {
  // Low enough that the middle of the sidebar has to scroll.
  await page.setViewportSize({ width: 1440, height: 480 })
  await signUp(page, 'Dana')
  await page.waitForLoadState('networkidle')
  const sidebar = page.getByRole('complementary')
  const switcher = sidebar.getByRole('button', { name: 'Switch workspace' })
  const before = await switcher.boundingBox()

  await switcher.click()
  await sidebar.getByRole('button', { name: 'New workspace' }).click()
  await expect(sidebar.getByLabel('What’s it called?')).toBeFocused()
  await expect(sidebar.getByRole('button', { name: 'Create it' })).toBeInViewport({ ratio: 1 })
  expect(await switcher.boundingBox()).toEqual(before)
  // A click near the right edge of the panel reaches it, and not the page behind it.
  const field = await sidebar.getByLabel('What’s it called?').boundingBox()
  if (!field) throw new Error('The field has no size')
  expect(field.x + field.width).toBeGreaterThan(248)
  await page.mouse.click(field.x + field.width - 4, field.y + field.height / 2)
  await expect(sidebar.getByLabel('What’s it called?')).toBeFocused()

  await page.keyboard.press('Escape')
  await sidebar.getByRole('button', { name: 'open your account menu' }).click()
  await expect(sidebar.getByRole('link', { name: 'Your account' })).toBeInViewport({ ratio: 1 })
  await expect(sidebar.getByRole('button', { name: 'Log out' })).toBeInViewport({ ratio: 1 })
  expect(await switcher.boundingBox()).toEqual(before)
})
