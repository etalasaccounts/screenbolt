import {
  AudioSample,
  AudioSampleSource,
  BufferTarget,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  Quality,
  type VideoSample,
  VideoSampleSink,
  VideoSampleSource,
  WebMOutputFormat,
} from 'mediabunny'

import { type Edit, fitBox, keptParts, lengthOf, type Range } from './edit.ts'
import { type Music, mixResult } from './mix-result.ts'
import type { OpenRecording } from './open-recording.ts'

interface SaveOptions {
  recording: OpenRecording
  edit: Edit
  music: Music | null
  /** From 0 to 1. */
  onProgress: (done: number) => void
  signal: AbortSignal
}

/** Makes the edited video. Rejects with the reason of the signal when that stops it. */
export async function saveEdit({ recording, edit, music, onProgress, signal }: SaveOptions): Promise<Blob> {
  const parts = keptParts(edit.cuts, recording.seconds)
  const crop = edit.crop && fitBox(edit.crop, recording)
  // H.264 needs an even size, also without a crop.
  const box = crop ?? fitBox({ x: 0, y: 0, width: recording.width, height: recording.height }, recording)
  const quality = new Quality({ bitrate: await chooseBitrate(recording), bitrateMode: 'variable' })
  const { format, videoCodec, audioCodec } = await chooseFormat(box, quality)
  const isWholePicture = box.width === recording.width && box.height === recording.height

  const output = new Output({ format, target: new BufferTarget() })
  const video = new VideoSampleSource({
    codec: videoCodec,
    quality,
    ...(!isWholePicture && {
      transform: { crop: { left: box.x, top: box.y, width: box.width, height: box.height } },
    }),
  })
  output.addVideoTrack(video)

  let sound: AudioSampleSource | null = null
  if (recording.audio || music) {
    sound = new AudioSampleSource({
      codec: audioCodec,
      quality: QUALITY_HIGH,
      // Opus knows only a few rates. The file of a screen recording already has this one.
      ...(audioCodec === 'opus' && { transform: { sampleRate: 48_000 } }),
    })
    output.addAudioTrack(sound)
  }

  try {
    await output.start()
    const total = lengthOf(parts)
    await Promise.all([
      writePicture({ recording, parts, target: video, signal, onSecond: (seconds) => onProgress(seconds / total) }),
      sound && writeSound({ recording, edit, parts, music, target: sound, signal }),
    ])
    await output.finalize()
  } catch (error) {
    if (output.state !== 'finalized') await output.cancel()
    signal.throwIfAborted()
    throw error
  }

  const { buffer } = output.target
  if (!buffer) throw new Error('The finished video is empty')
  return new Blob([buffer], { type: format.mimeType })
}

/** Below this, small text in a screen recording gets blurry. */
const LOWEST_BITRATE = 2_500_000

/**
 * A bit more than the recording itself has, because making a video again always loses a little.
 * Much more only makes the upload longer.
 */
async function chooseBitrate({ video }: OpenRecording): Promise<number> {
  const { averageBitrate } = await video.computePacketStats()
  return Math.max(LOWEST_BITRATE, Math.round(averageBitrate * 1.25))
}

/** MP4 plays everywhere, and most computers make it in hardware. Some browsers can only make WebM. */
async function chooseFormat({ width, height }: { width: number; height: number }, quality: Quality) {
  if (
    (await getFirstEncodableVideoCodec(['avc'], { width, height, quality })) &&
    (await getFirstEncodableAudioCodec(['aac'], { quality: QUALITY_HIGH }))
  ) {
    return { format: new Mp4OutputFormat(), videoCodec: 'avc', audioCodec: 'aac' } as const
  }
  const videoCodec = await getFirstEncodableVideoCodec(['vp9', 'vp8'], { width, height, quality })
  if (!videoCodec) throw new Error('This browser cannot make a video')
  return { format: new WebMOutputFormat(), videoCodec, audioCodec: 'opus' } as const
}

interface PictureOptions {
  recording: OpenRecording
  parts: readonly Range[]
  target: VideoSampleSource
  signal: AbortSignal
  onSecond: (seconds: number) => void
}

async function writePicture({ recording, parts, target, signal, onSecond }: PictureOptions) {
  const sink = new VideoSampleSink(recording.video)
  let partStart = 0

  for (const part of parts) {
    // A frame stays on screen until the next one. A screen that stands still can give one frame for many seconds.
    let shown: { sample: VideoSample; from: number } | null = null
    const write = async (until: number) => {
      if (!shown) return
      const { sample, from } = shown
      sample.setTimestamp(partStart + from - part.start)
      sample.setDuration(until - from)
      shown = null
      try {
        await target.add(sample)
      } finally {
        sample.close()
      }
      onSecond(partStart + until - part.start)
    }

    for await (const sample of sink.samples(part.start, part.end)) {
      if (signal.aborted) {
        sample.close()
        break
      }
      const from: number = shown ? sample.timestamp : part.start
      await write(from)
      shown = { sample, from }
    }
    await write(part.end)
    signal.throwIfAborted()
    partStart += part.end - part.start
  }
}

interface SoundOptions {
  recording: OpenRecording
  edit: Edit
  parts: readonly Range[]
  music: Music | null
  target: AudioSampleSource
  signal: AbortSignal
}

async function writeSound({ target, signal, ...input }: SoundOptions) {
  for await (const { channels, sampleRate, seconds } of mixResult(input)) {
    signal.throwIfAborted()
    const frames = channels[0]?.length ?? 0
    const data = new Float32Array(frames * channels.length)
    for (const [index, values] of channels.entries()) data.set(values, index * frames)
    const sample = new AudioSample({
      data,
      format: 'f32-planar',
      numberOfChannels: channels.length,
      sampleRate,
      timestamp: seconds,
    })
    try {
      await target.add(sample)
    } finally {
      sample.close()
    }
  }
}
