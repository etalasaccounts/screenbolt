import { AudioSampleSink } from 'mediabunny'

import { type Edit, lengthOf, type Range } from './edit.ts'
import { addSound, type Channels, limitPeaks, loudnessAt } from './mix-sound.ts'
import type { OpenRecording } from './open-recording.ts'

/** Sound that the person added. It plays once, from the start of the video. */
export interface Music {
  name: string
  sound: AudioBuffer
  /** From 0 to 1. */
  volume: number
  /** True when the sound of the recording goes away. */
  isAlone: boolean
}

const DEFAULT_RATE = 48_000

/** How loud the recording stays under the music, so that both can be heard. */
export const LOUDNESS_UNDER_MUSIC = 0.7

/** The sound of the result has the rate of the recording, so that its own sound stays untouched. */
export function soundRate(recording: Pick<OpenRecording, 'audio'>): number {
  return recording.audio?.sampleRate ?? DEFAULT_RATE
}

interface MixOptions {
  recording: OpenRecording
  edit: Edit
  parts: readonly Range[]
  /** Must have the rate from `soundRate`. */
  music: Music | null
}

interface Block {
  channels: Channels
  sampleRate: number
  seconds: number
}

/** The sound of the result, one second at a time, so that a long recording fits in memory. */
export async function* mixResult({ recording, edit, parts, music }: MixOptions): AsyncGenerator<Block> {
  const sampleRate = soundRate(recording)
  const channelCount = Math.min(2, Math.max(recording.audio?.numberOfChannels ?? 1, music?.sound.numberOfChannels ?? 1))
  const totalFrames = Math.round(lengthOf(parts) * sampleRate)
  const musicChannels = music
    ? Array.from({ length: music.sound.numberOfChannels }, (_, index) => music.sound.getChannelData(index))
    : null

  const newBlock = () =>
    Array.from({ length: channelCount }, () => new Float32Array(Math.min(sampleRate, totalFrames - blockStart)))
  let blockStart = 0
  let block = newBlock()

  const finishBlock = (): Block => {
    if (music && musicChannels) {
      addSound(block, musicChannels, { at: -blockStart, loudness: () => music.volume })
    }
    limitPeaks(block)
    const finished = { channels: block, sampleRate, seconds: blockStart / sampleRate }
    blockStart += block[0]?.length ?? 0
    block = newBlock()
    return finished
  }

  if (recording.audio && !music?.isAlone) {
    // A cut fades like a muted part, so that the two sides meet without a click.
    const silent = [...edit.mutes, ...edit.cuts]
    const loudness = music ? LOUDNESS_UNDER_MUSIC : 1
    for await (const { channels, part, from } of readSound(recording.audio, parts)) {
      const partStart = lengthOf(parts.slice(0, parts.indexOf(part)))
      const at = Math.round((partStart + from - part.start) * sampleRate)
      const end = at + (channels[0]?.length ?? 0)
      while (blockStart < totalFrames) {
        const start = blockStart
        addSound(block, channels, {
          at: at - start,
          loudness: (frame) => loudness * loudnessAt(silent, from + (start + frame - at) / sampleRate),
        })
        if (end < start + (block[0]?.length ?? 0)) break
        yield finishBlock()
      }
    }
  }
  while (blockStart < totalFrames) yield finishBlock()
}

/** The sound of the kept parts, in pieces. `from` is where a piece starts in the recording, in seconds. */
async function* readSound(audio: NonNullable<OpenRecording['audio']>, parts: readonly Range[]) {
  const sink = new AudioSampleSink(audio)
  for (const part of parts) {
    for await (const sample of sink.samples(part.start, part.end)) {
      try {
        const skipped = Math.max(0, Math.round((part.start - sample.timestamp) * sample.sampleRate))
        const last = Math.min(sample.numberOfFrames, Math.round((part.end - sample.timestamp) * sample.sampleRate))
        if (last > skipped) {
          const channels = Array.from({ length: sample.numberOfChannels }, (_, planeIndex) => {
            const values = new Float32Array(last - skipped)
            sample.copyTo(values, {
              planeIndex,
              format: 'f32-planar',
              frameOffset: skipped,
              frameCount: last - skipped,
            })
            return values
          })
          yield { channels, part, from: sample.timestamp + skipped / sample.sampleRate }
        }
      } finally {
        sample.close()
      }
    }
  }
}
