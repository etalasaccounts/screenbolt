import { describe, expect, it } from 'vitest'

import { addSound, limitPeaks, loudnessAt } from './mix-sound.ts'

const full = () => 1

describe('loudnessAt', () => {
  const mutes = [{ start: 1, end: 2 }]

  it('is silent for the whole range', () => {
    expect(loudnessAt(mutes, 1)).toBe(0)
    expect(loudnessAt(mutes, 1.999)).toBe(0)
  })

  it('fades right before and after it', () => {
    expect(loudnessAt(mutes, 0.9975)).toBeCloseTo(0.5)
    expect(loudnessAt(mutes, 2.0025)).toBeCloseTo(0.5)
    expect(loudnessAt(mutes, 0.5)).toBe(1)
  })
})

describe('addSound', () => {
  it('adds to what is there and stays inside the target', () => {
    const target = [new Float32Array([0.25, 0.25, 0.25])]
    addSound(target, [new Float32Array([0.5, 0.5, 0.5])], { at: -1, loudness: full })
    expect([...(target[0] ?? [])]).toEqual([0.75, 0.75, 0.25])
    addSound(target, [new Float32Array([0.25, 0.25])], { at: 2, loudness: full })
    expect([...(target[0] ?? [])]).toEqual([0.75, 0.75, 0.5])
  })

  it('puts one channel on both sides', () => {
    const target = [new Float32Array(1), new Float32Array(1)]
    addSound(target, [new Float32Array([0.5])], { at: 0, loudness: full })
    expect(target.map((channel) => channel[0])).toEqual([0.5, 0.5])
  })
})

it('limits peaks', () => {
  const sound = [new Float32Array([1.5, -2, 0.5])]
  limitPeaks(sound)
  expect([...(sound[0] ?? [])]).toEqual([1, -1, 0.5])
})
