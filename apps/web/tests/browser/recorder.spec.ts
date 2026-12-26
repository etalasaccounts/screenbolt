import { type BrowserContext, chromium, expect, type Page, test } from '@playwright/test'

import { signUp } from './sign-up.ts'

/** A browser with a pretend camera and microphone, that shares the tab with this title without asking. */
async function openBrowser(
  options: { blockMicrophone?: boolean } = {},
): Promise<{ context: BrowserContext; page: Page }> {
  const browser = await chromium.launch({
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--auto-select-tab-capture-source-by-title=Shared tab',
    ],
  })
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL ?? '' })
  if (options.blockMicrophone) {
    await context.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('No', 'NotAllowedError'))
      navigator.permissions.query = async () =>
        Object.assign(new EventTarget(), { state: 'prompt' }) as PermissionStatus
    })
  } else await context.grantPermissions(['camera', 'microphone'])
  const page = await context.newPage()
  return { context, page }
}

/** Something to share: a page of one color, that keeps changing a little. */
async function openSharedTab(context: BrowserContext) {
  const tab = await context.newPage()
  await tab.setContent(`<title>Shared tab</title><body style="margin:0;background:#123456"><p id="n"></p>
    <script>setInterval(() => { n.textContent = Date.now() }, 50)</script>`)
  return tab
}

/** Answers the upload, and keeps what was sent. */
async function catchUpload(page: Page): Promise<{ sent: () => string }> {
  let sent = ''
  await page.route('**/api/upload', async (route) => {
    sent = route.request().postDataBuffer()?.toString('latin1') ?? ''
    await route.fulfill({
      json: { success: true, url: 'https://cdn.example.test/v.webm', video: { id: 'saved-video' } },
    })
  })
  return { sent: () => sent }
}

/** The length of the video that gets uploaded, and where it has the white ring of the camera at the bottom. */
function readUploadedVideo(page: Page): Promise<{ seconds: number; left: boolean; right: boolean }> {
  return page.evaluate(async () => {
    const blob = await new Promise<Blob>((resolve) => {
      const append = FormData.prototype.append
      FormData.prototype.append = function (name: string, value: string | Blob) {
        if (value instanceof Blob && value.type.startsWith('video/')) resolve(value)
        return Reflect.apply(append, this, [name, value])
      }
    })
    const video = document.createElement('video')
    video.muted = true
    video.src = URL.createObjectURL(blob)
    await new Promise((resolve) => {
      video.onloadedmetadata = resolve
    })
    // Infinity when the file does not say it.
    const seconds = video.duration
    video.currentTime = 1
    await new Promise((resolve) => {
      video.onseeked = resolve
    })
    const { videoWidth: width, videoHeight: height } = video
    const context = new OffscreenCanvas(width, height).getContext('2d')
    context?.drawImage(video, 0, 0)
    const row = context?.getImageData(0, Math.round(height * 0.85), width, 1).data ?? []
    const isWhite = (x: number) => [0, 1, 2].every((channel) => (row[x * 4 + channel] ?? 0) > 200)
    const columns = Array.from({ length: Math.round(height * 0.3) }, (_, x) => x)
    return { seconds, left: columns.some(isWhite), right: columns.some((x) => isWhite(width - 1 - x)) }
  })
}

test('someone records a tab with their camera on it, and gets a link', async () => {
  const { context, page } = await openBrowser()
  await signUp(page, 'Dana')
  const tab = await openSharedTab(context)
  await page.bringToFront()
  await page.waitForLoadState('networkidle')

  await page.getByRole('button', { name: 'Record' }).first().click()
  await page.getByRole('switch', { name: 'Camera' }).click()
  await expect(page.getByText('We can hear you')).toBeVisible()
  await page.getByRole('button', { name: 'Start recording' }).click()
  await page.getByRole('button', { name: 'Start now' }).click()
  // Our own page is in the background now, as it is for everyone who records another tab.
  await tab.bringToFront()
  await expect(page.getByRole('timer', { name: 'Recorded' })).toHaveText('0:03', { timeout: 10_000 })
  await page.bringToFront()
  await page.getByRole('button', { name: 'Stop' }).click()

  const { sent } = await catchUpload(page)
  const uploaded = readUploadedVideo(page)
  await page.getByRole('button', { name: 'Save changes' }).click()
  const { seconds, ...ring } = await uploaded
  expect(ring).toEqual({ left: true, right: false })
  expect(seconds).toBeGreaterThan(2.5)
  expect(seconds).toBeLessThan(10)

  await page.waitForURL('**/watch/saved-video')
  expect(sent()).toMatch(/Content-Type: video\/(mp4|webm)/)
  await context.browser()?.close()
})

test('someone hears about a blocked microphone before the recording starts', async () => {
  const { context, page } = await openBrowser({ blockMicrophone: true })
  await signUp(page, 'Dana')
  await openSharedTab(context)
  await page.bringToFront()
  await page.waitForLoadState('networkidle')

  await page.getByRole('button', { name: 'Record' }).first().click()
  await page.getByRole('button', { name: 'Start recording' }).click()
  await expect(page.getByText('Nobody will hear you.')).toBeVisible()
  await expect(page.getByRole('timer')).toBeHidden()

  await page.getByRole('button', { name: 'Record without sound' }).click()
  await expect(page.getByRole('timer')).toBeVisible()
  await context.browser()?.close()
})

test('a recording survives a closed tab', async () => {
  const { context, page } = await openBrowser()
  await signUp(page, 'Dana')
  await openSharedTab(context)
  await page.bringToFront()
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Record' }).first().click()
  await page.getByRole('button', { name: 'Start recording' }).click()
  await page.getByRole('button', { name: 'Start now' }).click()
  await expect(page.getByRole('timer', { name: 'Recorded' })).toHaveText('0:03', { timeout: 10_000 })
  await page.close()

  const later = await context.newPage()
  await later.goto('/d')
  await expect(later.getByText('You left this behind')).toBeVisible()
  const { sent } = await catchUpload(later)
  await later.getByRole('button', { name: 'Keep it' }).click()
  await later.waitForURL('**/watch/saved-video')
  expect(sent().length).toBeGreaterThan(1000)

  await later.goto('/d')
  await later.waitForLoadState('networkidle')
  await expect(later.getByText('You left this behind')).toBeHidden()
  await context.browser()?.close()
})

test('a recording stops at the end of the plan, and nothing is lost', async () => {
  const { context, page } = await openBrowser()
  await signUp(page, 'Dana')
  await openSharedTab(context)
  await page.bringToFront()
  await page.waitForLoadState('networkidle')
  await page.clock.install()
  await page.getByRole('button', { name: 'Record' }).first().click()
  await expect(page.getByText('Up to 5 minutes on Free')).toBeVisible()
  await page.getByRole('button', { name: 'Start recording' }).click()
  await page.getByRole('button', { name: 'Start now' }).click()
  await expect(page.getByRole('timer', { name: 'Recorded' })).toHaveText('0:02', { timeout: 10_000 })

  await page.clock.fastForward(270_000)
  await expect(page.getByText(/seconds left on Free/)).toBeVisible()
  await page.clock.fastForward(30_000)
  await expect(page.getByText('That’s 5 minutes. We stopped and kept it all.')).toBeVisible()
  await page.getByRole('button', { name: 'Open it' }).click()
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible()
  await context.browser()?.close()
})
