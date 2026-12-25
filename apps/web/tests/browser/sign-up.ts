import type { Page } from '@playwright/test'

/** Creates an account through the form and ends on the video library. */
export async function signUp(page: Page, name: string) {
  const email = `${name.toLowerCase()}-${crypto.randomUUID()}@example.test`
  await page.goto('/signup')
  // The form works only after the scripts have loaded.
  await page.waitForLoadState('networkidle')
  await page.getByPlaceholder('Full name').fill(name)
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Password').fill('correct-horse')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL('**/home')
  return email
}
