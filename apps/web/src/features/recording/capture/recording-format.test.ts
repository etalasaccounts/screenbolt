import { afterEach, expect, it, vi } from 'vitest'

import { chooseFormat } from './recording-format.ts'

/** A browser that says it records `announced`, and fails at the start for `broken`. */
function useBrowser({ announced, broken }: { announced: string[]; broken?: string }) {
  class Recorder {
    static isTypeSupported = (type: string) => announced.some((start) => type.startsWith(start))
    readonly mimeType: string
    constructor(_: MediaStream, { mimeType }: { mimeType: string }) {
      this.mimeType = mimeType
    }
    start() {
      if (broken && this.mimeType.startsWith(broken)) throw new DOMException('No', 'NotSupportedError')
    }
    stop() {}
  }
  vi.stubGlobal('MediaRecorder', Recorder)
}

const stream = {} as MediaStream

afterEach(() => vi.unstubAllGlobals())

it('records MP4 where that works', () => {
  useBrowser({ announced: ['video/mp4', 'video/webm'] })
  expect(chooseFormat(stream)).toMatch(/^video\/mp4/)
})

it('records WebM when the browser only says that it can record MP4', () => {
  useBrowser({ announced: ['video/mp4', 'video/webm'], broken: 'video/mp4' })
  expect(chooseFormat(stream)).toBe('video/webm;codecs=vp9,opus')
})

it('records WebM in a browser without MP4', () => {
  useBrowser({ announced: ['video/webm;codecs=vp8'] })
  expect(chooseFormat(stream)).toBe('video/webm;codecs=vp8,opus')
})

it('leaves the choice to a browser that knows none of our formats', () => {
  useBrowser({ announced: [] })
  expect(chooseFormat(stream)).toBeUndefined()
})
