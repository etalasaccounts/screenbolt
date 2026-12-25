import { expect, it } from 'vitest'

import { cutAbove } from './pinned-screenshot.tsx'

const LAPTOP = { width: 1440, height: 900 }

it('keeps the pin in a low box', () => {
  expect(cutAbove(0.1, LAPTOP)).toBe(0)
  expect(cutAbove(0.5, LAPTOP)).toBeCloseTo(0.07)
  // The bottom of the picture is the bottom of the box.
  expect(cutAbove(0.95, LAPTOP)).toBeCloseTo(0.14)
  expect(cutAbove(0.5, { width: 390, height: 844 })).toBeCloseTo(0.376)
  // This picture is lower than the box.
  expect(cutAbove(0.9, { width: 2000, height: 900 })).toBe(0)
})
