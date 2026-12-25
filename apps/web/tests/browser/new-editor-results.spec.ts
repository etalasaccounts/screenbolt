import { expect, type Page, test } from '@playwright/test'

import { type Measured, measureVideo, type Sample } from './measure-video.ts'
import { openEditor, readDownload, samplePath, saveChanges } from './open-editor.ts'

/**
 * What someone gets out of the editor, measured from the finished video.
 *
 * Every sample lasts six seconds, and each second has its own colour.
 */
test.describe.configure({ mode: 'parallel' })

const ALL = ['red', 'green', 'blue', 'yellow', 'cyan', 'magenta']
const SAMPLES: Sample[] = ['colours.webm', 'colours.mp4', 'one-keyframe.webm', 'silent.webm']
const WITH_SOUND = SAMPLES.filter((sample) => sample !== 'silent.webm')

const isLoud = (values: number[]) => values.map((value) => value > 0.1)

/** Selects from second 1 to second 4. A press of an arrow key moves a handle by half a second. */
async function selectOneToFour(page: Page) {
  const start = page.getByRole('slider', { name: 'Start' })
  const end = page.getByRole('slider', { name: 'End' })
  for (let press = 0; press < 2; press++) await start.press('ArrowRight')
  for (let press = 0; press < 4; press++) await end.press('ArrowLeft')
}

async function edit(page: Page, button: string, done: string) {
  await page.getByRole('region', { name: 'Timeline' }).getByRole('button', { name: button }).click()
  await expect(page.getByText(done, { exact: true })).toBeVisible({ timeout: 20_000 })
}

async function cropOneStep(page: Page) {
  await page.getByRole('button', { name: 'Crop' }).click()
  await page.getByRole('button', { name: 'Move the bottom right corner' }).press('ArrowLeft')
  await page.getByRole('region', { name: 'Crop' }).getByRole('button', { name: 'Crop' }).click()
  await expect(page.getByText('Cropped', { exact: true })).toBeVisible({ timeout: 20_000 })
}

async function addMusic(page: Page, options: { replace: boolean }) {
  await page.getByRole('button', { name: 'Add audio' }).click()
  const panel = page.getByRole('region', { name: 'Add audio' })
  await panel.getByLabel('Audio file').setInputFiles(samplePath('music.ogg'))
  if (options.replace) await panel.getByRole('switch', { name: 'Replace the sound of the recording' }).check()
  await panel.getByRole('button', { name: 'Add audio' }).click()
  await expect(page.getByText('Audio added', { exact: true })).toBeVisible({ timeout: 10_000 })
}

function expectVideo(video: Measured, colours: string[], width = 320) {
  expect(video.colours).toEqual(colours)
  expect(Math.abs(video.seconds - colours.length)).toBeLessThanOrEqual(0.1)
  expect([video.width, video.height]).toEqual([width, 180])
}

async function download(page: Page, button: string) {
  const started = page.waitForEvent('download', { timeout: 20_000 })
  await page.getByRole('button', { name: button }).click()
  const file = await started
  return { name: file.suggestedFilename(), bytes: await readDownload(file) }
}

for (const sample of SAMPLES) {
  test.describe(sample, () => {
    test('saving without an edit keeps the whole recording', async ({ page }) => {
      await openEditor(page, sample)
      const video = await saveChanges(page)
      expectVideo(video, ALL)
      expect(isLoud(video.recording)).toEqual(sample === 'silent.webm' ? [] : ALL.map(() => true))
    })

    test('a trim keeps only the selection', async ({ page }) => {
      await openEditor(page, sample)
      await selectOneToFour(page)
      await edit(page, 'Trim video', 'Trimmed')
      expectVideo(await saveChanges(page), ['green', 'blue', 'yellow'])
    })

    test('a cut leaves the selection out', async ({ page }) => {
      await openEditor(page, sample)
      await selectOneToFour(page)
      await edit(page, 'Cut section', 'Cut out')
      const video = await saveChanges(page)
      expectVideo(video, ['red', 'cyan', 'magenta'])
      if (sample !== 'silent.webm') expect(isLoud(video.recording)).toEqual([true, true, true])
    })

    test('a crop takes off the edge and keeps the rest', async ({ page }) => {
      await openEditor(page, sample)
      await cropOneStep(page)
      const video = await saveChanges(page)
      expectVideo(video, ALL, 304)
      expect(video.rightEdge).toBe('red')
    })

    test('music is heard from the start and does not repeat', async ({ page }) => {
      await openEditor(page, sample)
      await addMusic(page, { replace: false })
      const video = await saveChanges(page)
      expectVideo(video, ALL)
      expect(isLoud(video.music)).toEqual([true, true, true, false, false, false])
      if (sample !== 'silent.webm') expect(isLoud(video.recording)).toEqual(ALL.map(() => true))
    })

    test('music can replace the sound of the recording', async ({ page }) => {
      await openEditor(page, sample)
      await addMusic(page, { replace: true })
      const video = await saveChanges(page)
      expectVideo(video, ALL)
      expect(isLoud(video.music)).toEqual([true, true, true, false, false, false])
      expect(isLoud(video.recording)).toEqual(ALL.map(() => false))
    })
  })
}

for (const sample of WITH_SOUND) {
  test.describe(sample, () => {
    test('mutes the selection', async ({ page }) => {
      await openEditor(page, sample)
      await selectOneToFour(page)
      await edit(page, 'Mute audio', 'Muted')
      const video = await saveChanges(page)
      expectVideo(video, ALL)
      expect(isLoud(video.recording)).toEqual([true, false, false, false, true, true])
    })

    test('mutes everything when nothing is selected', async ({ page }) => {
      await openEditor(page, sample)
      await edit(page, 'Mute audio', 'Muted')
      const video = await saveChanges(page)
      expectVideo(video, ALL)
      expect(isLoud(video.recording)).toEqual(ALL.map(() => false))
    })
  })
}

test.describe('edits add up', () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page, 'colours.webm')
    await selectOneToFour(page)
    await edit(page, 'Cut section', 'Cut out')
    await cropOneStep(page)
  })

  test('and undo with redo changes nothing', async ({ page }) => {
    await page.getByRole('button', { name: 'Undo', exact: true }).first().click()
    await page.getByRole('button', { name: 'Redo' }).click()
    expectVideo(await saveChanges(page), ['red', 'cyan', 'magenta'], 304)
  })

  test('and undo takes back the last one only', async ({ page }) => {
    await page.getByRole('button', { name: 'Undo', exact: true }).first().click()
    expectVideo(await saveChanges(page), ['red', 'cyan', 'magenta'])
  })

  test('and "Revert to original" takes back all of them', async ({ page }) => {
    await page.getByRole('button', { name: 'Revert to original' }).click()
    await expect(page.getByText('Your cut and the crop go away.')).toBeVisible()
    await page.getByRole('button', { name: 'Undo them all' }).click()
    expectVideo(await saveChanges(page), ALL)
  })
})

for (const sample of ['colours.webm', 'colours.mp4'] as const) {
  test(`${sample}: "Download as .webm" saves the edited video as WebM`, async ({ page }) => {
    await openEditor(page, sample)
    await selectOneToFour(page)
    await edit(page, 'Trim video', 'Trimmed')
    const { name, bytes } = await download(page, 'Download as .webm')
    expect(name).toMatch(/\.webm$/)
    // Every WebM file starts with these bytes, whatever its name says.
    expect(bytes.subarray(0, 4).toString('hex')).toBe('1a45dfa3')
    expectVideo(await measureVideo(page, bytes, 'video/webm'), ['green', 'blue', 'yellow'])
  })

  test(`${sample}: "Download the raw file" ignores every edit`, async ({ page }) => {
    await openEditor(page, sample)
    await selectOneToFour(page)
    await edit(page, 'Trim video', 'Trimmed')
    const { name, bytes } = await download(page, 'Download the raw file')
    const type = sample.split('.')[1]
    expect(name).toBe(`raw-recording.${type}`)
    expectVideo(await measureVideo(page, bytes, `video/${type}`), ALL)
  })
}

test('"Download as .gif" saves the edited video, 540 wide and 12 pictures a second', async ({ page }) => {
  await openEditor(page, 'colours.webm')
  await selectOneToFour(page)
  await edit(page, 'Trim video', 'Trimmed')
  const { name, bytes } = await download(page, 'Download as .gif')
  expect(name).toMatch(/\.gif$/)
  expect(bytes.subarray(0, 6).toString()).toBe('GIF89a')
  expect([bytes.readUInt16LE(6), bytes.readUInt16LE(8)]).toEqual([540, 304])
  // Each picture starts with a block that says how long it stays.
  const pictures = bytes.toString('latin1').split('\x21\xf9\x04').length - 1
  expect(pictures).toBe(36)
})

test('an audio file over 50 MB is refused and changes nothing', async ({ page }) => {
  await openEditor(page, 'colours.webm')
  await page.getByRole('button', { name: 'Add audio' }).click()
  const panel = page.getByRole('region', { name: 'Add audio' })
  await panel.getByLabel('Audio file').evaluate((input) => {
    if (!(input instanceof HTMLInputElement)) return
    const files = new DataTransfer()
    files.items.add(new File([new Uint8Array(51_000_000)], 'long.wav', { type: 'audio/wav' }))
    input.files = files.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await panel.getByRole('button', { name: 'Add audio' }).click()
  await expect(page.getByText('That audio file is too big')).toBeVisible()
  await page.getByRole('button', { name: 'Never mind' }).click()
  expectVideo(await saveChanges(page), ALL)
})
