import type { Range } from './edit.ts'

/** Sound as one list of values per channel, all equally long. */
export type Channels = Float32Array[]

/** Turning the sound off or on at once gives a click. This many seconds of fading prevents it. */
const FADE_SECONDS = 0.005

/** How loud the recording is at a moment, from 0 to 1. The fades lie outside the muted ranges. */
export function loudnessAt(mutes: readonly Range[], seconds: number): number {
  let loudness = 1
  for (const { start, end } of mutes) {
    if (seconds >= start && seconds < end) return 0
    const distance = seconds < start ? start - seconds : seconds - end
    loudness = Math.min(loudness, distance / FADE_SECONDS)
  }
  return loudness
}

interface Placement {
  /** Frame in the target where the first value of the source goes. Negative skips the start of the source. */
  at: number
  /** `frame` counts from the start of the target. */
  loudness: (frame: number) => number
}

/** Adds a sound to the target. One channel goes to every channel of the target. */
export function addSound(target: Channels, source: Channels, { at, loudness }: Placement): void {
  const length = target[0]?.length ?? 0
  const sourceLength = source[0]?.length ?? 0
  const first = Math.max(0, at)
  const last = Math.min(length, at + sourceLength)
  for (const [index, values] of target.entries()) {
    const from = source[index] ?? source[0]
    if (!from) return
    for (let frame = first; frame < last; frame++) {
      values[frame] = (values[frame] ?? 0) + (from[frame - at] ?? 0) * loudness(frame)
    }
  }
}

/** Two sounds together can be louder than a file can hold. */
export function limitPeaks(sound: Channels): void {
  for (const values of sound) {
    for (let frame = 0; frame < values.length; frame++) {
      values[frame] = Math.min(1, Math.max(-1, values[frame] ?? 0))
    }
  }
}
