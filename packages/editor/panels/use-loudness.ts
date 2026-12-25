import { useEffect, useState } from 'react'

import { loudnessOf } from '../logic/loudness'

export const BAR_COUNT = 96
const SILENCE = Array.from({ length: BAR_COUNT }, () => 0)

/** Reading the sound needs the whole file in memory at once. Above this the bars stay flat. */
const LARGEST_BYTES = 500 * 1024 * 1024
/** Enough for the height of a bar, and an hour of it fits in memory. */
const SAMPLE_RATE = 8000

export function useLoudness(blob: Blob | null): number[] {
  const [bars, setBars] = useState(SILENCE)

  useEffect(() => {
    setBars(SILENCE)
    if (!blob || blob.size > LARGEST_BYTES) return
    let isStopped = false

    async function read(source: Blob) {
      const sound = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await source.arrayBuffer())
      if (!isStopped) setBars(loudnessOf(sound.getChannelData(0), BAR_COUNT))
    }
    // A recording without sound cannot be decoded. Its bars stay flat.
    read(blob).catch(() => {})
    return () => {
      isStopped = true
    }
  }, [blob])

  return bars
}
