import { expect, it } from 'vitest'

import { dragBox } from './drag-box.ts'

const picture = { width: 1000, height: 600 }
const box = { x: 100, y: 100, width: 400, height: 300 }

it('moves the box without leaving the picture', () => {
  expect(dragBox(box, 'move', { x: 9999, y: -9999 }, picture)).toEqual({ ...box, x: 600, y: 0 })
})

it('keeps the opposite corner in place', () => {
  expect(dragBox(box, 'top-left', { x: 50, y: -20 }, picture)).toEqual({ x: 150, y: 80, width: 350, height: 320 })
  expect(dragBox(box, 'bottom-right', { x: 50, y: -20 }, picture)).toEqual({ ...box, width: 450, height: 280 })
})

it('never turns the box inside out', () => {
  expect(dragBox(box, 'top-left', { x: 9999, y: 9999 }, picture)).toEqual({ x: 436, y: 336, width: 64, height: 64 })
})
