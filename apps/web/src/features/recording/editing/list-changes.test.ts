import { expect, it } from 'vitest'

import { listChanges } from './list-changes.ts'

const range = { start: 0, end: 1 }
const none = { cuts: [], mutes: [], crop: null, music: null }
const crop = { x: 0, y: 0, width: 2, height: 2 }

it('names every change', () => {
  expect(listChanges({ ...none, cuts: [range, range], crop })).toBe('Your two cuts and the crop')
  expect(listChanges({ ...none, cuts: [range], mutes: [range], crop })).toBe('Your cut, muted part and the crop')
  expect(listChanges({ ...none, crop })).toBe('The crop')
})
