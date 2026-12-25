import GIF from 'gif.js'
import workerUrl from 'gif.js/dist/gif.worker.js?url'
import { CanvasSink } from 'mediabunny'

import { type Edit, fitBox, keptParts, lengthOf, toRecordingTime } from './edit.ts'
import type { OpenRecording } from './open-recording.ts'

const FRAMES_PER_SECOND = 12
const WIDTH = 540
/** Every frame is a whole picture in memory, so a long GIF would fill it. */
export const LONGEST_GIF_SECONDS = 30

interface GifOptions {
  recording: OpenRecording
  edit: Edit
  /** From 0 to 1. */
  onProgress: (done: number) => void
  signal: AbortSignal
}

/** Rejects with the reason of the signal when that stops it. */
export async function makeGif({ recording, edit, onProgress, signal }: GifOptions): Promise<Blob> {
  const parts = keptParts(edit.cuts, recording.seconds)
  const seconds = lengthOf(parts)
  const moments = Array.from({ length: Math.max(1, Math.round(seconds * FRAMES_PER_SECOND)) }, (_, index) =>
    toRecordingTime(parts, index / FRAMES_PER_SECOND),
  )
  const box = fitBox(edit.crop ?? { x: 0, y: 0, width: recording.width, height: recording.height }, recording)
  const height = Math.max(1, Math.round((WIDTH / box.width) * box.height))
  const gif = new GIF({ workers: 4, workerScript: workerUrl, width: WIDTH, height, quality: 10 })

  const sink = new CanvasSink(recording.video, {
    width: WIDTH,
    height,
    fit: 'fill',
    crop: { left: box.x, top: box.y, width: box.width, height: box.height },
  })
  let done = 0
  for await (const picture of sink.canvasesAtTimestamps(moments)) {
    signal.throwIfAborted()
    done++
    onProgress((done / moments.length) * 0.5)
    const context = picture?.canvas.getContext('2d')
    if (!context) continue
    gif.addFrame(context.getImageData(0, 0, WIDTH, height), { delay: 1000 / FRAMES_PER_SECOND })
  }

  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => {
      gif.abort()
      reject(signal.reason)
    })
    gif.on('progress', (part) => onProgress(0.5 + part * 0.5))
    gif.on('finished', resolve)
    gif.render()
  })
}
