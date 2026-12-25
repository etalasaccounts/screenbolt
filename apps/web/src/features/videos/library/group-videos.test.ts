import { expect, test } from 'vitest'

import { groupVideos } from './group-videos.ts'

/** Without a zone, so that the test gives the same answer everywhere. */
const at = (createdAt: string) => ({ createdAt })

test('groups by week, then by month, and names the year only when it is another one', () => {
  const groups = groupVideos(
    [
      at('2026-12-23T09:00'),
      at('2026-12-21T00:00'),
      at('2026-12-20T23:59'),
      at('2026-11-02T09:00'),
      at('2025-12-30T09:00'),
    ],
    new Date('2026-12-25T12:00'),
  )
  expect(groups.map(({ title, videos }) => [title, videos.length])).toEqual([
    ['This week', 2],
    ['Earlier in December', 1],
    ['November', 1],
    ['December 2025', 1],
  ])
})

test('a week that began last month still counts as this week', () => {
  const groups = groupVideos([at('2026-06-29T10:00'), at('2026-06-27T10:00')], new Date('2026-07-01T12:00'))
  expect(groups.map((group) => group.title)).toEqual(['This week', 'June'])
})
