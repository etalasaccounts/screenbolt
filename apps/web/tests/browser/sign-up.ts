import type { Page } from '@playwright/test'

/** Creates an account through the form and ends on the video library. Returns its email address. */
export async function signUp(page: Page, name: string): Promise<string> {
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
