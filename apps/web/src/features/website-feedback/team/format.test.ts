import { describe, expect, it } from 'vitest'

import { firstName, formatWhen, readButtonState } from './format.ts'

const NOW = new Date('2026-12-24T12:00:00Z').getTime()
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString()
const DAY = 24 * 60

describe('formatWhen', () => {
  it.each([
    [0, 'Just now'],
    [59, '59 min ago'],
    [3 * DAY, 'Dec 21'],
    [365 * DAY, 'Dec 24, 2025'],
  ])('%i minutes ago is "%s"', (minutes, text) => expect(formatWhen(ago(minutes), NOW)).toBe(text))
})

describe('readButtonState', () => {
  it.each([
    [{ lastSeenAt: null, isHidden: false }, { state: 'waiting' }],
    [{ lastSeenAt: ago(2 * DAY), isHidden: false }, { state: 'connected' }],
    [
      { lastSeenAt: ago(3 * DAY), isHidden: false },
      { state: 'gone', silentDays: 3 },
    ],
    // Nobody can see a hidden button, so its silence says nothing.
    [{ lastSeenAt: ago(9 * DAY), isHidden: true }, { state: 'hidden' }],
  ])('%o is %o', (website, state) => expect(readButtonState(website, NOW)).toEqual(state))
})

it('takes the first name', () => {
  expect(firstName(' Maya Lindqvist')).toBe('Maya')
})
