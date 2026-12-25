import { expect, type Page, test } from '@playwright/test'

/** Creates an account through the form and ends on the video library. */
async function signUp(page: Page, name: string) {
  const email = `${name.toLowerCase()}-${crypto.randomUUID()}@example.test`
  await page.goto('/signup')
  // The form works only after the scripts have loaded.
  await page.waitForLoadState('networkidle')
  await page.getByLabel('Full name').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('correct-horse')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL('**/d')
  return email
}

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
  await page.getByRole('checkbox', { name: 'Protect with PIN' }).click()
  const pin = await page.getByRole('button', { name: /Copy PIN$/ }).innerText()

  const visitor = await (await browser.newContext()).newPage()
  const response = await visitor.goto(`/watch/${id}`)
  expect(await response?.text()).not.toContain('Quarterly numbers')
  await visitor.waitForLoadState('networkidle')
  const wrongPin = pin.includes('000000') ? '111111' : '000000'
  await visitor.getByPlaceholder('000000').fill(wrongPin)
  await visitor.getByRole('button', { name: 'Watch' }).click()
  await expect(visitor.getByText('Incorrect PIN')).toBeVisible()

  await visitor.getByPlaceholder('000000').fill(/\d{6}/.exec(pin)?.[0] ?? '')
  await visitor.getByRole('button', { name: 'Watch' }).click()
  await expect(visitor.getByText('Quarterly numbers')).toBeVisible()
})

test('a removed member no longer sees the videos of the team', async ({ page, browser }) => {
  await signUp(page, 'Dana')
  await addVideo(page, 'Team video')
  const invite = await (await page.request.post('/api/workspace/invite', { data: {} })).json()

  const member = await (await browser.newContext()).newPage()
  await signUp(member, 'Sam')
  await member.goto(`/invite/${invite.data.token}`)
  await member.waitForLoadState('networkidle')
  await member.getByRole('button', { name: 'Join' }).click()
  await expect(member.getByText('Team video')).toBeVisible()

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
  await expect(visitor.getByText('Product demo')).toBeVisible()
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
