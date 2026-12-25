import { join } from 'node:path'
import { type Download, expect, type Page } from '@playwright/test'
import postgres from 'postgres'

import { databaseUrl } from '../database-setup.ts'
import { type Measured, measureVideo, type Sample } from './measure-video.ts'
import { signUp } from './sign-up.ts'

export const samplePath = (name: string) => join(import.meta.dirname, 'samples', name)

export async function giveProPlan(email: string) {
  const database = postgres(databaseUrl, { max: 1 })
  await database`
    insert into subscriptions (id, user_id, plan, current_period_end)
    select gen_random_uuid(), id, 'pro', now() + interval '30 days' from users where email = ${email}`
  await database.end()
}

/** Records with our own recorder, in a browser that answers with a sample instead of a real recording. */
export async function openEditor(
  page: Page,
  sample: Sample | { path: string },
  plan: 'free' | 'pro' = 'pro',
): Promise<void> {
  const path = typeof sample === 'string' ? samplePath(sample) : sample.path
  const type = path.endsWith('.mp4') ? 'video/mp4' : 'video/webm'
  await page.route('**/the-sample', (route) => route.fulfill({ path, contentType: type }))
  await page.addInitScript((mimeType) => {
    class SampleRecorder extends EventTarget {
      static isTypeSupported = () => true
      mimeType = mimeType
      state = 'inactive'
      start() {
        this.state = 'recording'
      }
      async stop() {
        this.state = 'inactive'
        const data = await (await fetch('/the-sample')).blob()
        this.dispatchEvent(Object.assign(new Event('dataavailable'), { data }))
        this.dispatchEvent(new Event('stop'))
      }
    }
    Object.assign(window, { MediaRecorder: SampleRecorder })
    navigator.mediaDevices.getDisplayMedia = async () => document.createElement('canvas').captureStream()
  }, type)

  const email = await signUp(page, 'Dana')
  if (plan === 'pro') await giveProPlan(email)
  await page.goto('/d?editor=new')
  // It has the second name in a browser without a microphone, as soon as it knows.
  const start = page.getByRole('button', { name: /^(Start recording|Record without sound)$/ })
  // The button works only after the scripts have loaded.
  await expect(async () => {
    await page.getByRole('button', { name: 'Record' }).first().click({ timeout: 1000 })
    await expect(start).toBeVisible({ timeout: 1000 })
  }).toPass()
  await start.click()
  await page.getByRole('button', { name: 'Start now' }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('region', { name: 'Timeline' })).toBeVisible()
}

/** Presses "Save changes" and measures the video that would go to the server. */
export async function saveChanges(page: Page): Promise<Measured> {
  const upload = page.waitForRequest('**/api/upload', { timeout: 20_000 })
  await page.route('**/api/upload', (route) => route.fulfill({ json: { success: false } }))
  await page.getByRole('button', { name: 'Save changes' }).click()
  const body = (await upload).postDataBuffer() ?? Buffer.alloc(0)
  // A form with files: every part has a few lines about it, an empty line, and then its content.
  const type = /Content-Type: (video\/\w+)/.exec(body.toString('latin1'))
  if (!type?.[1]) throw new Error('No video in the upload')
  const from = body.indexOf('\r\n\r\n', type.index) + 4
  const boundary = body.subarray(0, body.indexOf('\r\n'))
  return measureVideo(page, body.subarray(from, body.indexOf(boundary, from) - 2), type[1])
}

export async function readDownload(download: Download): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  return Buffer.concat(chunks)
}
