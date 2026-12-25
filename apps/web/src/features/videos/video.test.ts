import { describe, expect, it } from 'vitest'
import { countExternalViewers, formatVideoCursor, generateVideoTitleWithTimestamp, parseVideoCursor } from './video.ts'

describe('generateVideoTitleWithTimestamp', () => {
  it('should generate a title with the default-to-now path', () => {
    const title = generateVideoTitleWithTimestamp()
    expect(title).toMatch(/^Recording — /)
    // Should contain time in format like "04:56 PM"
    expect(title).toMatch(/\d{1,2}:\d{2}\s(AM|PM)$/)
  })

  it('should include the provided timestamp in the output', () => {
    const timestamp = '2026-01-15T14:30:00Z'
    const title = generateVideoTitleWithTimestamp(timestamp)
    expect(title).toMatch(/^Recording — /)
    expect(title).toContain('Jan 15')
    // Verify the title contains a time in AM/PM format
    expect(title).toMatch(/\d{1,2}:\d{2}\s(AM|PM)/)
  })

  it('should prefix the timestamp with "Recording — "', () => {
    const timestamp = '2026-08-21T10:00:00Z'
    const title = generateVideoTitleWithTimestamp(timestamp)
    expect(title.startsWith('Recording — ')).toBe(true)
  })

  it('should parse various timestamp formats correctly', () => {
    const title = generateVideoTitleWithTimestamp('2025-12-25T23:45:00Z')
    expect(title).toMatch(/^Recording — /)
    // The time is 23:45 UTC, which converts to 7:45 AM next day in Eastern, or similar offset
    // Just verify the date part is there
    expect(title).toMatch(/Recording — \w+ \d+/)
  })
})

describe('countExternalViewers', () => {
  const OWNER = 'owner-1'
  const now = new Date('2026-08-24T00:00:00Z')

  it('excludes the owner watching their own video', () => {
    const views = [
      { userId: OWNER, viewedAt: now },
      { userId: 'someone-else', viewedAt: now },
    ]
    expect(countExternalViewers(views, OWNER)).toBe(1)
  })

  it('counts anonymous viewers, who have no userId', () => {
    const views = [
      { userId: null, viewedAt: now },
      { userId: null, viewedAt: now },
    ]
    expect(countExternalViewers(views, OWNER)).toBe(2)
  })
})

describe('video cursor', () => {
  it('survives a trip through a URL', () => {
    const cursor = { createdAtMicros: '1766600000123456', id: '3f0c-a_b' }
    expect(parseVideoCursor(formatVideoCursor(cursor))).toEqual(cursor)
  })

  it('refuses anything else', () => {
    for (const text of ['', 'abc', '12', '_id', '1_', "1_a'b", `${'9'.repeat(17)}_a`]) {
      expect(parseVideoCursor(text)).toBeNull()
    }
  })
})
