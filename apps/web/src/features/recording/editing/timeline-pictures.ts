import { AudioSampleSink, CanvasSink } from 'mediabunny'

import type { Box } from './edit.ts'
import type { OpenRecording } from './open-recording.ts'

const PICTURE_HEIGHT = 168

/** One small picture of the recording for each moment, as soon as it is ready. */
export async function* readPictures(recording: OpenRecording, crop: Box | null, moments: readonly number[]) {
  const sink = new CanvasSink(recording.video, {
    height: PICTURE_HEIGHT,
    ...(crop && { crop: { left: crop.x, top: crop.y, width: crop.width, height: crop.height } }),
  })
  let index = 0
  for await (const picture of sink.canvasesAtTimestamps(moments)) {
    if (picture) yield { index, canvas: picture.canvas }
    index++
  }
}

export const PEAKS_PER_SECOND = 20

/** How loud the recording is, `PEAKS_PER_SECOND` times a second, from 0 to 1. */
export async function readPeaks(audio: NonNullable<OpenRecording['audio']>, seconds: number, signal: AbortSignal) {
  const peaks = new Float32Array(Math.ceil(seconds * PEAKS_PER_SECOND))
  for await (const sample of new AudioSampleSink(audio).samples()) {
    if (signal.aborted) {
      sample.close()
      return null
    }
    const values = new Float32Array(sample.numberOfFrames)
    sample.copyTo(values, { planeIndex: 0, format: 'f32-planar' })
    for (const [frame, value] of values.entries()) {
      const index = Math.floor((sample.timestamp + frame / sample.sampleRate) * PEAKS_PER_SECOND)
      if (index < peaks.length) peaks[index] = Math.max(peaks[index] ?? 0, Math.abs(value))
    }
    sample.close()
  }
  return peaks
}
