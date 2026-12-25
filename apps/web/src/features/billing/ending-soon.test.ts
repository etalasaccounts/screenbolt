import { describe, expect, it } from 'vitest'

import { isReminderDue } from './ending-soon.tsx'

describe('isReminderDue', () => {
  const now = new Date('2027-01-20T10:00:00Z')

  it('reminds in the last week', () => {
    expect(isReminderDue('2027-01-23T10:00:00Z', now, null)).toBe(true)
  })

  it('waits until a week before', () => {
    expect(isReminderDue('2027-02-23T10:00:00Z', now, null)).toBe(false)
  })

  it('stays quiet after the plan ended', () => {
    expect(isReminderDue('2027-01-19T10:00:00Z', now, null)).toBe(false)
  })

  it('reminds once a day', () => {
    expect(isReminderDue('2027-01-23T10:00:00Z', now, now.toDateString())).toBe(false)
  })
})
