import { expect, test } from '@playwright/test'
import postgres from 'postgres'

import { databaseUrl } from '../database-setup.ts'
import { signUp } from './sign-up.ts'

async function addVideos(email: string, count: number) {
  const client = postgres(databaseUrl, { max: 1 })
  await client`
    insert into videos (id, title, user_id, workspace_id)
    select gen_random_uuid(), 'Video ' || number, users.id, workspaces.id
    from users join workspaces on workspaces.user_id = users.id, generate_series(1, ${count}) as number
    where users.email = ${email}`
  await client.end()
}

const windows = [
  { name: 'a computer', width: 1440, height: 900 },
  { name: 'a phone', width: 390, height: 844 },
  { name: 'a window with no room above or below the button', width: 1440, height: 400 },
]

for (const { name, width, height } of windows) {
  test(`every menu of a video opens in full on ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    // The page then scrolls at once, so that the test sees where the menu ends up.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await addVideos(await signUp(page, 'Dana'), 5)
    await page.reload({ waitUntil: 'networkidle' })

    const buttons = page.getByRole('button', { name: 'Actions for Video' })
    await expect(buttons).toHaveCount(5)
    for (const button of await buttons.all()) {
      await button.click()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name: 'Copy link', exact: true })).toBeFocused()
      for (const action of ['Copy link', 'Rename', 'Save to Drive', 'Save to Dropbox', 'Delete']) {
        await expect(page.getByRole('button', { name: action, exact: true })).toBeInViewport({ ratio: 1 })
      }
      await page.keyboard.press('Escape')
      await expect(button).toBeFocused()
    }
  })
}
