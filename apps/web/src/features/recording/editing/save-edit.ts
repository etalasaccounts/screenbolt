import {
  AudioSample,
  AudioSampleSource,
  BufferTarget,
  EncodedPacketSink,
  EncodedVideoPacketSource,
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
  /** Otherwise the kind that fits best. */
  isWebM: boolean
  /** From 0 to 1. */
  onProgress: (done: number) => void
  signal: AbortSignal
}

/** Makes the edited video. Rejects with the reason of the signal when that stops it. */
export async function saveEdit({ recording, edit, music, isWebM, onProgress, signal }: SaveOptions): Promise<Blob> {
  const parts = keptParts(edit.cuts, recording.seconds)
  const picture = await choosePicture({ recording, edit, isWebM })
  const output = new Output({ format: picture.format, target: new BufferTarget() })
  output.addVideoTrack(picture.source)

  let sound: AudioSampleSource | null = null
  if (recording.audio || music) {
    sound = new AudioSampleSource({
      codec: picture.audioCodec,
      quality: QUALITY_HIGH,
      // Opus knows only a few rates. The file of a screen recording already has this one.
      ...(picture.audioCodec === 'opus' && { transform: { sampleRate: 48_000 } }),
    })
    output.addAudioTrack(sound)
  }

  try {
    await output.start()
    const onSecond = (seconds: number) => onProgress(seconds / lengthOf(parts))
    await Promise.all([
      picture.isCopy
        ? copyPicture({ recording, target: picture.source, signal, onSecond })
        : writePicture({ recording, parts, target: picture.source, signal, onSecond }),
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
  return new Blob([buffer], { type: picture.format.mimeType })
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

const MP4 = ['avc'] as const
const WEBM = ['vp9', 'vp8'] as const

/** How the picture gets into the new file, and which file that is. */
async function choosePicture({ recording, edit, isWebM }: Pick<SaveOptions, 'recording' | 'edit' | 'isWebM'>) {
  const { width, height } = recording
  // Without a cut or a crop the picture stays as it is. That takes no time and loses nothing.
  if (edit.cuts.length === 0 && !edit.crop) {
    const codec = await recording.video.getCodec()
    if (codec === 'avc' && !isWebM) {
      const audioCodec = (await getFirstEncodableAudioCodec(['aac', 'opus'], { quality: QUALITY_HIGH })) ?? 'aac'
      return {
        isCopy: true,
        format: new Mp4OutputFormat(),
        source: new EncodedVideoPacketSource(codec),
        audioCodec,
      } as const
    }
    if (codec === 'vp8' || codec === 'vp9' || codec === 'av1') {
      const source = new EncodedVideoPacketSource(codec)
      return { isCopy: true, format: new WebMOutputFormat(), source, audioCodec: 'opus' } as const
    }
  }

  // Encoders need an even size, also without a crop.
  const box = fitBox(edit.crop ?? { x: 0, y: 0, width, height }, recording)
  const quality = new Quality({ bitrate: await chooseBitrate(recording), bitrateMode: 'variable' })
  const options = {
    quality,
    ...((box.width !== width || box.height !== height) && {
      transform: { crop: { left: box.x, top: box.y, width: box.width, height: box.height } },
    }),
  }
  const size = { width: box.width, height: box.height, quality }
  // MP4 plays everywhere, and most computers make it in hardware. Some browsers can only make WebM.
  const mp4Codec = isWebM ? null : await getFirstEncodableVideoCodec([...MP4], size)
  if (mp4Codec && (await getFirstEncodableAudioCodec(['aac'], { quality: QUALITY_HIGH }))) {
    const source = new VideoSampleSource({ codec: mp4Codec, ...options })
    return { isCopy: false, format: new Mp4OutputFormat(), source, audioCodec: 'aac' } as const
  }
  const codec = await getFirstEncodableVideoCodec([...WEBM], size)
  if (!codec) throw new Error('This browser cannot make a video')
  const source = new VideoSampleSource({ codec, ...options })
  return { isCopy: false, format: new WebMOutputFormat(), source, audioCodec: 'opus' } as const
}

interface CopyOptions {
  recording: OpenRecording
  target: EncodedVideoPacketSource
  signal: AbortSignal
  onSecond: (seconds: number) => void
}

async function copyPicture({ recording: { video }, target, signal, onSecond }: CopyOptions) {
  const decoderConfig = await video.getDecoderConfig()
  for await (const packet of new EncodedPacketSink(video).packets()) {
    signal.throwIfAborted()
    await target.add(packet, decoderConfig ? { decoderConfig } : undefined)
    onSecond(packet.timestamp + packet.duration)
  }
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
