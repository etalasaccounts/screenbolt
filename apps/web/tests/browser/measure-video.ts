import type { Page } from '@playwright/test'

export interface Measured {
  type: string
  width: number
  height: number
  seconds: number
  /** The colour left of the middle, at each half second: 0.5, 1.5, and so on. */
  colours: string[]
  /** The colour at the right edge at the first of those moments. The samples have a white bar there. */
  rightEdge: string
  /** How loud the tone of the recording and the tone of the music are in each second, from 0 to 1. */
  recording: number[]
  music: number[]
}

export type Sample = 'colours.webm' | 'colours.mp4' | 'one-keyframe.webm' | 'silent.webm'

/** The tones in the samples, in hertz. */
const RECORDING_TONE = 440
const MUSIC_TONE = 880

/** Reads a video the way a viewer gets it, with nothing but the browser's own player. */
export function measureVideo(page: Page, bytes: Buffer, type: string): Promise<Measured> {
  const input = { base64: bytes.toString('base64'), type, tones: [RECORDING_TONE, MUSIC_TONE] }
  return page.evaluate(async ({ base64, type, tones }) => {
    const blob = await (await fetch(`data:${type};base64,${base64}`)).blob()
    const video = document.createElement('video')
    video.muted = true
    video.src = URL.createObjectURL(blob)
    const until = (event: string) => new Promise((resolve) => video.addEventListener(event, resolve, { once: true }))
    await until('loadeddata')
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })

    const names: Record<string, string> = {
      '100': 'red',
      '010': 'green',
      '001': 'blue',
      '110': 'yellow',
      '011': 'cyan',
      '101': 'magenta',
      '111': 'white',
      '000': 'black',
    }
    function colourAt(x: number): string {
      const [red = 0, green = 0, blue = 0] = context?.getImageData(x, canvas.height / 2, 1, 1).data ?? []
      return names[[red, green, blue].map((value) => (value > 127 ? 1 : 0)).join('')] ?? 'unknown'
    }

    const colours: string[] = []
    let rightEdge = ''
    for (let time = 0.5; time < video.duration; time++) {
      const seeked = until('seeked')
      video.currentTime = time
      await seeked
      // "seeked" can come a moment before the new picture is there. The browser decodes this one itself.
      await video.play()
      await new Promise((resolve) => video.requestVideoFrameCallback(resolve))
      video.pause()
      context?.drawImage(video, 0, 0)
      colours.push(colourAt(canvas.width / 4))
      rightEdge ||= colourAt(canvas.width - 4)
    }

    /** How much of one tone there is in each whole second (the Goertzel algorithm), without the edges. */
    async function loudness(tone: number): Promise<number[]> {
      const rate = 48_000
      const sound = await new OfflineAudioContext(1, 1, rate)
        .decodeAudioData(await blob.arrayBuffer())
        .catch(() => null)
      if (!sound) return []
      const samples = sound.getChannelData(0)
      return colours.map((_, second) => {
        const part = samples.subarray((second + 0.25) * rate, (second + 0.75) * rate)
        const turn = 2 * Math.cos((2 * Math.PI * tone) / rate)
        let last = 0
        let beforeLast = 0
        for (const sample of part) {
          const next = sample + turn * last - beforeLast
          beforeLast = last
          last = next
        }
        const power = last * last + beforeLast * beforeLast - turn * last * beforeLast
        return part.length ? Math.round((200 * Math.sqrt(Math.max(0, power))) / part.length) / 100 : 0
      })
    }

    const [recording = [], music = []] = await Promise.all(tones.map(loudness))
    return {
      type: blob.type,
      width: video.videoWidth,
      height: video.videoHeight,
      seconds: Math.round(video.duration * 10) / 10,
      colours,
      rightEdge,
      recording,
      music,
    }
  }, input)
}
