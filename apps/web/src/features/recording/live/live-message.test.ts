import { expect, it } from 'vitest'

import { liveMessage } from './live-message.ts'

const live = {
  elapsedMs: 42_000,
  isPaused: false,
  isMuted: false,
  isOnline: true,
  maxSeconds: 300,
  planName: 'Free',
}

it('warns when the plan is about to stop the recording', () => {
  expect(liveMessage({ ...live, elapsedMs: 269_000 })).toBeNull()
  expect(liveMessage({ ...live, elapsedMs: 270_000, isMuted: true })).toBe('30 seconds left on Free')
  expect(liveMessage({ ...live, elapsedMs: 299_000 })).toBe('1 second left on Free')
})

it('never warns about time on a plan without a limit', () => {
  expect(liveMessage({ ...live, elapsedMs: 9_000_000, maxSeconds: null })).toBeNull()
})

it('tells what the viewers will miss', () => {
  expect(liveMessage({ ...live, isMuted: true })).toBe('You’re muted')
  expect(liveMessage({ ...live, isPaused: true, isMuted: true })).toMatch(/^Paused/)
  expect(liveMessage({ ...live, isOnline: false })).toMatch(/^You’re offline/)
})
