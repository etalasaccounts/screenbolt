import { formatShortDate } from '#/shared/format.ts'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/** "Just now", "5 min ago", and the day when it is longer than an hour ago. */
export function formatWhen(date: string, now = Date.now()): string {
  const minutes = Math.floor((now - new Date(date).getTime()) / MINUTE)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  return formatShortDate(date, now)
}

/** The number of days after which a silent button is worth a warning. A website can have a quiet weekend. */
const SILENT_DAYS = 3

/** How the button on the website is doing. `silentDays` is set when we have not seen it for too long. */
export function readButtonState(website: { lastSeenAt: string | null; isHidden: boolean }, now = Date.now()) {
  if (website.lastSeenAt === null) return { state: 'waiting' } as const
  if (website.isHidden) return { state: 'hidden' } as const
  const silentDays = Math.floor((now - new Date(website.lastSeenAt).getTime()) / DAY)
  return silentDays >= SILENT_DAYS ? ({ state: 'gone', silentDays } as const) : ({ state: 'connected' } as const)
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}
