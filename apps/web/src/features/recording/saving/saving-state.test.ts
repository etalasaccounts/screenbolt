import { expect, it } from 'vitest'

import { ApiClientError } from '#/shared/http/api-fetch.ts'
import { problemOf, secondsOver, timeLeft } from './saving-state.ts'

const free = { planName: 'Free', maxSeconds: 300, maxVideos: 15, videoCount: 3, hasFullEditing: false }
const refused = new ApiClientError('No', 'VALIDATION_ERROR', 400)

it('accepts a recording that stopped at the limit', () => {
  expect(secondsOver(300.4, free)).toBe(0)
  expect(secondsOver(372, free)).toBe(72)
  expect(secondsOver(9000, { ...free, maxSeconds: null })).toBe(0)
})

it('finds out why a video was refused', () => {
  expect(problemOf(new ApiClientError('No', 'UNAUTHORIZED', 401), 10, null)).toBe('logged-out')
  expect(problemOf(refused, 372, free)).toBe('too-long')
  expect(problemOf(refused, 10, { ...free, videoCount: 15 })).toBe('no-room')
  expect(problemOf(refused, 10, free)).toBe('failed')
  expect(problemOf(new Error('?'), 10, null)).toBe('failed')
})

it('says how long an upload still takes', () => {
  expect(timeLeft(1, 9000)).toBeNull()
  expect(timeLeft(50, 60_000)).toBe('about a minute')
  expect(timeLeft(25, 60_000)).toBe('about 3 minutes')
  expect(timeLeft(90, 60_000)).toBe('less than a minute')
})
