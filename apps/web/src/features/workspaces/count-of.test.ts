import { expect, it } from 'vitest'

import { countOf } from './count-of.ts'

it.each([
  [0, 'No videos'],
  [1, 'One video'],
  [9, 'Nine videos'],
  [12, '12 videos'],
])('writes %i as "%s"', (count, text) => expect(countOf(count, 'video')).toBe(text))
