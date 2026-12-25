import { expect, it } from 'vitest'

import { contain, cover, placeCamera } from './camera-position.ts'

it('keeps the camera inside the picture in every corner', () => {
  for (const x of [0, 1]) {
    for (const y of [0, 1]) {
      const { size, left, top } = placeCamera(1280, 720, { x, y })
      expect(left).toBeGreaterThan(0)
      expect(top).toBeGreaterThan(0)
      expect(left + size).toBeLessThan(1280)
      expect(top + size).toBeLessThan(720)
    }
  }
})

it('cuts the sides of a wide camera to fill a square', () => {
  expect(cover(1280, 720, 1)).toEqual({ left: 280, top: 0, width: 720, height: 720 })
  expect(cover(720, 1280, 1)).toEqual({ left: 0, top: 280, width: 720, height: 720 })
})

it('shows a whole window after it changed its shape', () => {
  expect(contain(500, 500, 1000, 500)).toEqual({ left: 250, top: 0, width: 500, height: 500 })
})
