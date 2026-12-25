import { expect, type FrameLocator, type Page, test } from '@playwright/test'
import { signUp } from './sign-up'

/** Opens the editor the way the recorder does, with a two second recording of a moving square. */
async function openEditor(page: Page): Promise<FrameLocator> {
  await signUp(page, 'Dana')
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 180
    const context = canvas.getContext('2d')
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: 'video/webm' })
    const chunks: Blob[] = []
    recorder.ondataavailable = (event) => chunks.push(event.data)
    const drawing = setInterval(() => {
      context?.clearRect(0, 0, 320, 180)
      context?.fillRect((Date.now() / 10) % 300, 80, 20, 20)
    }, 30)
    recorder.start()
    await new Promise((resolve) => setTimeout(resolve, 2000))
    recorder.stop()
    await new Promise((resolve) => {
      recorder.onstop = resolve
    })
    clearInterval(drawing)

    const frame = document.createElement('iframe')
    frame.title = 'Editor'
    frame.style.cssText = 'position: fixed; inset: 0; width: 100vw; height: 100vh'
    window.addEventListener('message', (event) => {
      if (event.data?.type !== 'screenbolt-editor-ready') return
      const blob = new Blob(chunks, { type: 'video/webm' })
      frame.contentWindow?.postMessage({ type: 'screenbolt-editor-init', blob }, location.origin)
    })
    frame.src = '/record/editor-frame'
    document.body.replaceChildren(frame)
  })
  return page.frameLocator('iframe[title="Editor"]')
}

for (const type of ['webm', 'gif']) {
  test(`"Download as .${type}" saves a file and uploads nothing`, async ({ page }) => {
    const uploads: string[] = []
    page.on('request', (request) => request.url().includes('/api/upload') && uploads.push(request.url()))
    const editor = await openEditor(page)

    const download = page.waitForEvent('download')
    await editor.getByText(`Download as .${type}`).click()
    expect((await download).suggestedFilename()).toMatch(new RegExp(`\\.${type}$`))
    expect(uploads).toEqual([])
  })
}

test('"Save to Screenbolt" uploads the recording and opens its page', async ({ page }) => {
  await page.route('**/api/upload', (route) =>
    route.fulfill({ json: { success: true, url: 'https://cdn.example.test/v.webm', video: { id: 'saved-video' } } }),
  )
  const editor = await openEditor(page)
  const upload = page.waitForRequest('**/api/upload')
  await editor.getByText('Save to Screenbolt').click()
  expect((await upload).postDataBuffer()?.toString('latin1')).toContain('Content-Type: video/webm')
  await page.waitForURL('**/watch/saved-video')
})
