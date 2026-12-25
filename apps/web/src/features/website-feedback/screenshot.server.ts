import { randomUUID } from 'node:crypto'

import { ValidationError } from '#/shared/http/errors.ts'
import { isStorageConfigured, putObject } from '#/shared/storage/bunny.ts'
import { readImageType } from './image-type.ts'

/** Vercel refuses a larger request. The sender makes the picture smaller until it fits. */
const MAX_BYTES = 3 * 1024 * 1024

export type Screenshot = Uint8Array<ArrayBuffer>

export function checkScreenshot(screenshot: Screenshot | null): void {
  if (screenshot && (!readImageType(screenshot) || screenshot.length > MAX_BYTES)) {
    throw new ValidationError('The screenshot must be a JPEG of at most 3 MB')
  }
}

/** Returns the address of the picture. A comment without one is better than no comment. */
export async function saveScreenshot(websiteId: string, screenshot: Screenshot | null): Promise<string | null> {
  const image = screenshot && readImageType(screenshot)
  if (!image || !isStorageConfigured()) return null
  const stored = await putObject(
    `feedback/${websiteId}/${randomUUID()}.${image.extension}`,
    new Blob([screenshot]),
    image.contentType,
  )
  return stored.url
}
