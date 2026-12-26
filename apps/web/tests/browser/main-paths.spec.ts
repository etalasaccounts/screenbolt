import { expect, type Page, test } from '@playwright/test'
import { givePremium } from './give-premium.ts'
import { signUp } from './sign-up.ts'

async function addVideo(page: Page, title: string): Promise<string> {
  const response = await page.request.post('/api/videos', {
    data: { title, videoUrl: 'https://cdn.example.test/video.mp4' },
  })
  expect(response.ok()).toBe(true)
  return (await response.json()).data.id
}

test('someone signs up, logs out and logs in again', async ({ page, context }) => {
  const email = await signUp(page, 'Dana')
  await context.clearCookies()

  await page.goto('/d')
  await expect(page).toHaveURL(/\/login\?callbackUrl=/)
  await page.waitForLoadState('networkidle')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('wrong-password')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByText('Those two don’t match')).toBeVisible()

  await page.getByLabel('Password').fill('correct-horse')
  await page.getByRole('button', { name: 'Log in' }).click()
  await page.waitForURL('**/d')
})

test('a visitor needs the PIN to watch a protected video', async ({ page, browser }) => {
  await signUp(page, 'Dana')
  const id = await addVideo(page, 'Quarterly numbers')
  await page.goto(`/watch/${id}`)
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Share' }).click()
  await page.getByRole('switch', { name: 'Ask for a PIN' }).click()
  const pin = /\d{6}/.exec(await page.getByText(/^PIN: \d{6}$/).innerText())?.[0] ?? ''

  const visitor = await (await browser.newContext()).newPage()
  const response = await visitor.goto(`/watch/${id}`)
  expect(await response?.text()).not.toContain('Quarterly numbers')
  await visitor.waitForLoadState('networkidle')
  await visitor.getByLabel('PIN').fill(pin === '000000' ? '111111' : '000000')
  await visitor.getByRole('button', { name: 'Watch' }).click()
  await expect(visitor.getByText('That’s not it')).toBeVisible()

  await visitor.getByLabel('PIN').fill(pin)
  await visitor.getByRole('button', { name: 'Watch' }).click()
  await expect(visitor.getByRole('heading', { name: 'Quarterly numbers' })).toBeVisible()
})

test('people comment, answer and take a comment back', async ({ page, browser }) => {
  await signUp(page, 'Dana')
  const id = await addVideo(page, 'Product demo')

  const viewer = await (await browser.newContext()).newPage()
  const email = await signUp(viewer, 'Mira')
  await viewer.goto(`/watch/${id}`)
  await viewer.waitForLoadState('networkidle')
  await viewer.getByLabel('Add a comment').fill('Does it send right away?')
  await viewer.getByRole('button', { name: 'Post' }).click()
  await expect(viewer.getByRole('listitem').getByText('Does it send right away?')).toBeVisible()

  const response = await page.goto(`/watch/${id}`)
  expect(await response?.text()).not.toContain(email)
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Reply' }).click()
  await page.getByLabel('Reply to Mira').fill('Right away.')
  await page.getByRole('button', { name: 'Post' }).click()
  await expect(page.getByRole('listitem').getByText('Right away.').first()).toBeVisible()

  await viewer.getByRole('button', { name: 'Delete' }).click()
  await viewer.getByRole('status').getByRole('button', { name: 'Delete' }).click()
  await expect(viewer.getByText('No comments yet.')).toBeVisible()
})

test('inviting people comes with Premium', async ({ page }) => {
  await signUp(page, 'Dana')
  expect((await page.request.post('/api/workspace/invite', { data: {} })).status()).toBe(403)
  await page.goto('/d/workspace')
  await page.waitForLoadState('networkidle')
  await page.getByRole('link', { name: 'Go Premium' }).click()

  const dialog = page.getByRole('alertdialog')
  await expect(dialog.getByText('Rp99.000')).toBeVisible()
  await dialog.getByRole('button', { name: 'One more' }).click()
  await expect(dialog.getByText('Rp198.000')).toBeVisible()
  await dialog.getByText('A year, 2 months free').click()
  await expect(dialog.getByText('Rp1.980.000')).toBeVisible()
})

test('a removed member no longer sees the videos of the team', async ({ page, browser }) => {
  await givePremium(await signUp(page, 'Dana'), 2)
  await addVideo(page, 'Team video')
  const invite = await (await page.request.post('/api/workspace/invite', { data: {} })).json()

  const member = await (await browser.newContext()).newPage()
  await signUp(member, 'Sam')
  await member.goto(`/invite/${invite.data.token}`)
  await member.waitForLoadState('networkidle')
  await member.getByRole('button', { name: 'Join' }).click()
  await expect(member.getByText('Team video')).toBeVisible()
  await member.goto('/d/settings/billing')
  await expect(member.getByText('Dana pays for everyone in')).toBeVisible()

  const third = await (await browser.newContext()).newPage()
  await signUp(third, 'Kim')
  await third.goto(`/invite/${invite.data.token}`)
  await third.waitForLoadState('networkidle')
  await third.getByRole('button', { name: 'Join' }).click()
  await expect(third.getByRole('heading', { name: 'There’s no room yet' })).toBeVisible()

  await page.goto('/d/workspace')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Remove Sam' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByText('Sam', { exact: true })).toBeHidden()

  await member.goto('/d')
  await member.waitForLoadState('networkidle')
  await expect(member.getByText('Team video')).toBeHidden()
})

test('a video link opens for anyone', async ({ page, browser }) => {
  await signUp(page, 'Dana')
  const id = await addVideo(page, 'Product demo')

  const visitor = await (await browser.newContext()).newPage()
  await visitor.goto(`/watch/${id}`)
  await expect(visitor.getByRole('heading', { name: 'Product demo' })).toBeVisible()
  await expect(visitor.locator('video')).toHaveAttribute('src', 'https://cdn.example.test/video.mp4')
})

test('the owner finds and deletes a video', async ({ page }) => {
  await signUp(page, 'Dana')
  await addVideo(page, 'Quarterly numbers')
  await addVideo(page, 'Product demo')

  await page.goto('/d?q=quarter')
  await expect(page.getByText('Quarterly numbers')).toBeVisible()
  await expect(page.getByText('Product demo')).toBeHidden()

  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Actions for Quarterly numbers' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Quarterly numbers', { exact: true })).toBeHidden()
})

test('the empty library fits on a tablet', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await signUp(page, 'Dana')
  await expect(page.getByText('Got a video already?')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768)
})
