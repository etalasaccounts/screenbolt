import { expect, test } from '@playwright/test'
import { signUp } from './sign-up.ts'

test('someone alone in a workspace renames and deletes it from the menu', async ({ page }) => {
  await signUp(page, 'Dana')
  const created = await (await page.request.post('/api/workspace', { data: { name: 'Side project' } })).json()
  await page.request.post('/api/workspace/switch', { data: { workspaceId: created.data.workspace.id } })
  await page.goto('/d/workspace')
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('heading', { name: 'Just you so far' })).toBeVisible()

  await page.getByRole('button', { name: 'Actions for Side project' }).click()
  await page.getByRole('button', { name: 'Rename workspace' }).click()
  await expect(page.getByLabel('Workspace name')).toBeFocused()
  await page.getByLabel('Workspace name').fill('Acme Studio')
  await page.keyboard.press('Enter')
  const switcher = page.getByRole('complementary').getByRole('button', { name: 'Switch workspace' })
  await expect(switcher).toHaveText(/Acme Studio/)
  await expect(page.getByLabel('Workspace name')).toBeHidden()

  await page.getByRole('button', { name: 'Actions for Acme Studio' }).click()
  await page.getByRole('button', { name: 'Delete workspace' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await page.waitForURL('**/d')
  await expect(switcher).not.toHaveText(/Acme Studio/)
})
