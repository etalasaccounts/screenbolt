import { describe, expect, it } from 'vitest'

import { moveArea, moveCorner, toEvenPixels } from './crop-area'
import { describeUndoingAll } from './edits'
import { formatTime } from './format-time'
import { loudnessOf } from './loudness'
import { moveHandle } from './selection'

const video = { width: 1280, height: 720 }
const whole = { left: 0, top: 0, ...video }

describe('formatTime', () => {
  it.each([
    [0, '0:00'],
    [38.9, '0:38'],
    [252, '4:12'],
    [3661, '1:01:01'],
    [Number.POSITIVE_INFINITY, '0:00'],
  ])('writes %s seconds as %s', (seconds, text) => {
    expect(formatTime(seconds)).toBe(text)
  })
})

describe('moveHandle', () => {
  it('stays inside the video', () => {
    expect(moveHandle('start', -1, { start: 0.2, end: 1, duration: 100 })).toBe(0)
    expect(moveHandle('end', 2, { start: 0, end: 0.5, duration: 100 })).toBe(1)
  })

  it('keeps half a second between the two handles', () => {
    expect(moveHandle('start', 0.9, { start: 0, end: 0.5, duration: 100 })).toBeCloseTo(0.495)
    expect(moveHandle('end', 0, { start: 0.5, end: 1, duration: 3600 }) * 3600).toBeCloseTo(1800.5)
  })
})

describe('loudnessOf', () => {
  it('measures each part against the loudest one', () => {
    expect(loudnessOf(new Float32Array([0.1, -0.5, 0.25, 0]), 2)).toEqual([1, 0.5])
  })

  it('is flat for noise that nobody hears, and without sound', () => {
    expect(loudnessOf(new Float32Array([0.001, 0.002]), 2)).toEqual([0, 0])
    expect(loudnessOf(new Float32Array(), 2)).toEqual([0, 0])
  })
})

describe('the crop area', () => {
  it('keeps the opposite corner in place', () => {
    expect(moveCorner(whole, 'top-left', 100, 50, video)).toEqual({ left: 100, top: 50, width: 1180, height: 670 })
    expect(moveCorner(whole, 'bottom-right', -100, -50, video)).toEqual({ left: 0, top: 0, width: 1180, height: 670 })
  })

  it('stays inside the video and never gets too small', () => {
    expect(moveCorner(whole, 'top-left', -20, -20, video)).toEqual(whole)
    expect(moveCorner(whole, 'bottom-left', 5000, -5000, video)).toEqual({ left: 1216, top: 0, width: 64, height: 64 })
    expect(moveArea({ left: 10, top: 10, width: 100, height: 100 }, 5000, -50, video)).toEqual({
      left: 1180,
      top: 0,
      width: 100,
      height: 100,
    })
  })

  it('has an even size for the encoder', () => {
    expect(toEvenPixels({ left: 3.7, top: 1, width: 101.2, height: 99 })).toEqual({
      left: 2,
      top: 0,
      width: 100,
      height: 98,
    })
  })
})

describe('describeUndoingAll', () => {
  it.each([
    [['crop'], 'Your crop goes away.'],
    [['cut', 'cut'], 'Your two cuts go away.'],
    [['cut', 'crop', 'cut'], 'Your two cuts and the crop go away.'],
    [['audio', 'mute', 'cut'], 'Your cut, the muted part and the added audio go away.'],
  ] as const)('%s', (kinds, text) => {
    expect(describeUndoingAll([...kinds])).toBe(text)
  })
})
