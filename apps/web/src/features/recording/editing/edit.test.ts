import { describe, expect, it } from 'vitest'

import {
  addRange,
  cutOut,
  fitBox,
  isCovered,
  isUntouched,
  keepOnly,
  keptParts,
  removeRange,
  toRecordingTime,
  toResultRanges,
  toResultTime,
  untouched,
} from './edit.ts'

describe('ranges', () => {
  it('joins ranges that touch or overlap, in order', () => {
    const ranges = addRange([{ start: 5, end: 6 }], { start: 1, end: 2 })
    expect(ranges).toEqual([
      { start: 1, end: 2 },
      { start: 5, end: 6 },
    ])
    expect(addRange(ranges, { start: 2, end: 5.5 })).toEqual([{ start: 1, end: 6 }])
  })

  it('ignores an empty range', () => {
    expect(addRange([], { start: 3, end: 3 })).toEqual([])
  })

  it('takes a hole out of a range', () => {
    expect(removeRange([{ start: 0, end: 10 }], { start: 4, end: 6 })).toEqual([
      { start: 0, end: 4 },
      { start: 6, end: 10 },
    ])
  })
})

it('knows when ranges cover another one together', () => {
  const ranges = [
    { start: 0, end: 2 },
    { start: 2, end: 5 },
  ]
  expect(isCovered(ranges, { start: 1, end: 5 })).toBe(true)
  expect(isCovered(ranges, { start: 1, end: 6 })).toBe(false)
})

describe('cutting', () => {
  it('keeps what is around a cut', () => {
    const edit = cutOut(untouched, { start: 4, end: 6 }, 10)
    expect(keptParts(edit?.cuts ?? [], 10)).toEqual([
      { start: 0, end: 4 },
      { start: 6, end: 10 },
    ])
  })

  it('keeps an earlier cut inside a trim', () => {
    const cut = cutOut(untouched, { start: 4, end: 6 }, 10) ?? untouched
    const trimmed = keepOnly(cut, { start: 2, end: 8 }, 10)
    expect(keptParts(trimmed?.cuts ?? [], 10)).toEqual([
      { start: 2, end: 4 },
      { start: 6, end: 8 },
    ])
  })

  it('refuses to remove everything', () => {
    expect(cutOut(untouched, { start: 0, end: 10 }, 10)).toBeNull()
    expect(keepOnly(untouched, { start: 3, end: 3.01 }, 10)).toBeNull()
  })

  it('knows when nothing changed', () => {
    expect(isUntouched(untouched)).toBe(true)
    expect(isUntouched({ ...untouched, mutes: [{ start: 0, end: 1 }] })).toBe(false)
  })
})

describe('times', () => {
  const parts = [
    { start: 2, end: 4 },
    { start: 6, end: 8 },
  ]

  it('goes from the result to the recording and back', () => {
    for (const seconds of [0, 1, 2, 3.5]) {
      expect(toResultTime(parts, toRecordingTime(parts, seconds))).toBeCloseTo(seconds)
    }
  })

  it('puts a removed moment at the cut', () => {
    expect(toResultTime(parts, 5)).toBe(2)
    expect(toResultTime(parts, 0)).toBe(0)
    expect(toResultTime(parts, 99)).toBe(4)
  })

  it('starts the next part exactly at the cut', () => {
    expect(toRecordingTime(parts, 2)).toBe(6)
  })

  it('shortens a range by what was cut out of it, and drops one that is gone', () => {
    expect(toResultRanges(parts, [{ start: 3, end: 7 }])).toEqual([{ start: 1, end: 3 }])
    expect(toResultRanges(parts, [{ start: 4.5, end: 5.5 }])).toEqual([])
  })
})

describe('fitBox', () => {
  const picture = { width: 1281, height: 721 }

  it('gives an even size inside the picture', () => {
    expect(fitBox({ x: -5, y: 10.4, width: 5000, height: 101 }, picture)).toEqual({
      x: 0,
      y: 10,
      width: 1280,
      height: 100,
    })
  })

  it('never gives an empty box', () => {
    expect(fitBox({ x: 5000, y: 5000, width: 0, height: 0 }, picture)).toMatchObject({ width: 2, height: 2 })
  })
})
