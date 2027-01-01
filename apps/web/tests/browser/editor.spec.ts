import { readFile } from 'node:fs/promises'
import { chromium, expect, type Page, test } from '@playwright/test'

import { givePremium } from './give-premium.ts'
import { openEditor } from './open-editor.ts'
import { signUp } from './sign-up.ts'

/** Records another tab for a few seconds, and ends in the editor. */
async function recordAndOpenEditor(): Promise<Page> {
  const browser = await chromium.launch({
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--auto-select-tab-capture-source-by-title=Shared tab',
    ],
  })
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL ?? '' })
  await context.grantPermissions(['camera', 'microphone'])
  const page = await context.newPage()
  await givePremium(await signUp(page, 'Dana'), 1)
  const tab = await context.newPage()
  await tab.setContent(`<title>Shared tab</title><p id="n"></p>
    <script>setInterval(() => { n.textContent = Date.now() }, 50)</script>`)

  await page.goto('/d')
  await page.bringToFront()
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Record' }).first().click()
  await page.getByRole('button', { name: 'Start recording' }).click()
  await page.getByRole('button', { name: 'Start now' }).click()
  await expect(page.getByRole('timer', { name: 'Recorded' })).toHaveText('0:03', { timeout: 10_000 })
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('heading', { name: 'Edit recording' })).toBeAttached()
  return page
}

test('someone cuts and crops a recording, and the result is what gets saved', async () => {
  const page = await recordAndOpenEditor()
  const end = page.getByRole('slider', { name: 'End' })
  const seconds = async () => Number(await end.getAttribute('aria-valuemax'))
  const before = await seconds()
  const start = page.getByRole('slider', { name: 'Start' })
  await start.press('ArrowRight')
  await start.press('ArrowRight')
  await page.getByRole('button', { name: 'Trim video' }).click()
  await expect.poll(seconds).toBeCloseTo(before - 1, 1)

  await page.getByRole('button', { name: 'Undo', exact: true }).first().click()
  await expect.poll(seconds).toBeCloseTo(before, 1)
  await page.getByRole('button', { name: 'Redo', exact: true }).click()

  await page.getByRole('button', { name: 'Crop', exact: true }).click()
  await page.getByRole('button', { name: 'Move the bottom right corner' }).press('ArrowLeft')
  const crop = page.getByRole('region', { name: 'Crop' })
  const [width = 0, height = 0] = ((await crop.getByText(/^\d+ by \d+$/).textContent()) ?? '').split(' by ').map(Number)
  await crop.getByRole('button', { name: 'Crop' }).click()

  await page.route('**/api/upload**', () => {})
  const saved = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.context().setOffline(true)
  await page.getByRole('button', { name: 'Save to this computer' }).click()
  const file = await (await saved).path()
  const bytes = (await readFile(file)).toString('base64')
  const result = await page.evaluate(async (base64) => {
    const video = document.createElement('video')
    video.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0))]))
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve
      video.onerror = reject
    })
    return { width: video.videoWidth, height: video.videoHeight, seconds: video.duration }
  }, bytes)
  expect(result).toMatchObject({ width, height })
  expect(result.seconds).toBeCloseTo(before - 1, 0)
  await page.context().browser()?.close()
})

test('the progress only goes up, and gets to the end before the dialog goes away', async ({ page }) => {
  await openEditor(page, 'colours.webm')
  await page.getByRole('slider', { name: 'Start' }).press('ArrowRight')
  await page.getByRole('button', { name: 'Trim video' }).click()
  await page.route('**/api/upload**', () => {})
  const shown = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const values: number[] = []
        new MutationObserver((_, observer) => {
          const bar = document.querySelector('[role="alertdialog"] [role="progressbar"]')
          if (bar) values.push(Number(bar.getAttribute('aria-valuenow')))
          else if (values.length > 0) {
            observer.disconnect()
            resolve(values)
          }
        }).observe(document.body, { subtree: true, childList: true, attributeFilter: ['aria-valuenow'] })
      }),
  )
  await page.getByRole('button', { name: 'Save changes' }).click()
  const values = await shown
  expect(values).toEqual(values.toSorted((a, b) => a - b))
  expect(values.at(-1)).toBe(100)
})

test('leaving asks first, because the recording is nowhere else', async () => {
  const page = await recordAndOpenEditor()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Stay' }).click()
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Delete it' }).click()
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeHidden()
  await page.context().browser()?.close()
})

test('cropping, cutting and adding audio ask for Premium on the free plan, and trimming does not', async ({ page }) => {
  await openEditor(page, 'colours.webm', 'free')
  await page.getByRole('button', { name: 'Add audio' }).click()
  await expect(page.getByText('Adding music comes with Premium')).toBeVisible()
  await expect(page.getByLabel('Audio file')).toBeHidden()
  await page.getByRole('button', { name: 'Not now' }).click()

  await page.getByRole('button', { name: 'Crop', exact: true }).click()
  await expect(page.getByText('Cropping comes with Premium')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Move the bottom right corner' })).toBeHidden()
  await page.getByRole('button', { name: 'Not now' }).click()

  const end = page.getByRole('slider', { name: 'End' })
  const before = Number(await end.getAttribute('aria-valuemax'))
  await page.getByRole('slider', { name: 'Start' }).press('ArrowRight')
  await page.getByRole('button', { name: 'Cut section' }).click()
  await expect(page.getByText('Cutting out a part comes with Premium')).toBeVisible()
  await expect(end).toHaveAttribute('aria-valuemax', String(before))

  await page.getByRole('button', { name: 'Trim video' }).click()
  await expect(page.getByText('Trimmed', { exact: true })).toBeVisible()
  await expect(page.getByText('Cutting out a part comes with Premium')).toBeHidden()
})
