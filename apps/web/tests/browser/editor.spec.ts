import { expect, type FrameLocator, type Page, test } from '@playwright/test'
import { signUp } from './sign-up.ts'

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

test('"Save changes" hands the recording to the page around the editor', async ({ page }) => {
  const editor = await openEditor(page)
  const saved = page.evaluate(
    () =>
      new Promise((resolve) => {
        window.addEventListener('message', ({ data }) => {
          if (data?.type === 'screenbolt-editor-save')
            resolve({ type: data.blob.type, seconds: Math.round(data.seconds) })
        })
      }),
  )
  await editor.getByText('Save changes').click()
  expect(await saved).toEqual({ type: 'video/webm', seconds: 2 })
})

test('someone crops, undoes it, and gets the original back', async ({ page }) => {
  const editor = await openEditor(page)
  const shape = () =>
    editor
      .locator('video')
      .evaluate((video) => video instanceof HTMLVideoElement && [video.videoWidth, video.videoHeight])
  await expect.poll(shape).toEqual([320, 180])

  await editor.getByRole('button', { name: 'Crop' }).click()
  await editor.getByRole('button', { name: 'Move the bottom right corner' }).press('ArrowLeft')
  await expect(editor.getByText('304 by 180')).toBeVisible()
  await editor.getByRole('region', { name: 'Crop' }).getByRole('button', { name: 'Crop' }).click()
  await expect.poll(shape).toEqual([304, 180])

  await editor.getByRole('button', { name: 'Undo', exact: true }).first().click()
  await expect.poll(shape).toEqual([320, 180])
  await editor.getByRole('button', { name: 'Redo' }).click()
  await expect.poll(shape).toEqual([304, 180])

  await editor.getByRole('button', { name: 'Revert to original' }).click()
  await expect(editor.getByText('Your crop goes away.')).toBeVisible()
  await editor.getByRole('button', { name: 'Undo them all' }).click()
  await expect.poll(shape).toEqual([320, 180])
})

test('cropping, cutting and adding audio ask for Premium on the free plan, and trimming does not', async ({ page }) => {
  const editor = await openEditor(page)
  await expect(editor.getByRole('button', { name: 'Add audio' })).toBeEnabled()
  await page.locator('iframe').evaluate((frame) => {
    if (!(frame instanceof HTMLIFrameElement)) return
    frame.contentWindow?.postMessage({ type: 'screenbolt-editor-plan', hasFullEditing: false }, location.origin)
  })
  await editor.getByRole('button', { name: 'Add audio' }).click()
  await expect(editor.getByText('Adding music comes with Premium')).toBeVisible()
  await editor.getByRole('button', { name: 'Not now' }).click()

  await editor.getByRole('button', { name: 'Crop' }).click()
  await expect(editor.getByText('Cropping comes with Premium')).toBeVisible()
  await expect(editor.getByRole('button', { name: 'Move the bottom right corner' })).toBeHidden()
  await editor.getByRole('button', { name: 'Not now' }).click()

  await editor.getByRole('slider', { name: 'Start' }).press('ArrowRight')
  await editor.getByRole('button', { name: 'Cut section' }).click()
  await expect(editor.getByText('Cutting out a part comes with Premium')).toBeVisible()
  await editor.getByRole('button', { name: 'Not now' }).click()
  await editor.getByRole('button', { name: 'Trim video' }).click()
  await expect(editor.getByText('Trimmed', { exact: true })).toBeVisible()
})
