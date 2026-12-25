import { readFile } from 'node:fs/promises'
import { chromium, expect, type Page, test } from '@playwright/test'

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
  await signUp(page, 'Dana')
  const tab = await context.newPage()
  await tab.setContent(`<title>Shared tab</title><p id="n"></p>
    <script>setInterval(() => { n.textContent = Date.now() }, 50)</script>`)

  await page.goto('/d?editor=new')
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
  const end = page.getByRole('slider', { name: 'End of the selection' })
  const seconds = async () => Number(await end.getAttribute('aria-valuemax'))
  const before = await seconds()
  await page.getByRole('slider', { name: 'Start of the selection' }).press('Shift+ArrowRight')
  await page.getByRole('button', { name: 'Trim video' }).click()
  await expect.poll(seconds).toBeCloseTo(before - 1, 1)

  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect.poll(seconds).toBeCloseTo(before, 1)
  await page.getByRole('button', { name: 'Redo', exact: true }).click()

  await page.getByRole('button', { name: 'Crop', exact: true }).click()
  await page.getByRole('button', { name: 'Bottom right corner' }).press('Shift+ArrowLeft')
  const crop = page.getByRole('region', { name: 'Crop' })
  const [width = 0, height = 0] = ((await crop.getByText(/^\d+ by \d+$/).textContent()) ?? '').split(' by ').map(Number)
  await crop.getByRole('button', { name: 'Crop' }).click()

  // Another page cannot see the video, so the browser itself measures what is about to be sent.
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
