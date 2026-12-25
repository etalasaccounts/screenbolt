/**
 * Shared video utilities that multiple layers need.
 * Domain logic that should not be duplicated across services and routes.
 */

export function generateVideoTitleWithTimestamp(userTimestamp?: string): string {
  const now = userTimestamp ? new Date(userTimestamp) : new Date()
  const timestamp = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  return `Recording — ${timestamp}`
}

/**
 * Time-saved reporting.
 *
 * The value Screenbolt sells is the meeting that didn't happen, so the headline
 * metric is time saved rather than raw views:
 *
 *   time saved = video duration x number of people who watched it
 *
 * Only viewers other than the owner count. Recording a 5-minute video costs the
 * owner the same 5 minutes the live meeting would have, so the owner saves
 * roughly nothing; everyone else saves the whole duration, because they would
 * have had to sit through it live. Excluding the owner also means re-watching
 * your own video cannot inflate the number -- a metric you can pump without
 * doing any real work is a metric nobody trusts.
 *
 * Repeat views are already collapsed upstream (recordVideoView keeps one row per
 * person per video), which is exactly the denominator this metric wants: one
 * person watching ten times did not avoid ten meetings.
 *
 * The database computes it, in whole seconds of video: rounding to minutes would
 * drop short clips, and a 40-second recording that someone watched is a real
 * saving. The display decides how to phrase it.
 *
 * This is an estimate, not a measurement, and it errs low on purpose -- no
 * padding for scheduling overhead or meeting small talk. Always surface it
 * labelled as an estimate.
 */
export const TIME_SAVED_WINDOW_DAYS = 90

/**
 * How many people other than the owner have watched. Anonymous viewers (no
 * userId, identified only by session) are external by definition.
 */
export function countExternalViewers(views: { userId: string | null }[], ownerId: string): number {
  return views.filter((view) => view.userId !== ownerId).length
}

/** The cursor of a page of videos, as it appears in a URL. */
export function formatVideoCursor(video: { createdAtMicros: string; id: string }): string {
  return `${video.createdAtMicros}_${video.id}`
}

export function parseVideoCursor(cursor: string): { createdAtMicros: string; id: string } | null {
  const match = /^(\d{1,16})_([\w-]{1,64})$/.exec(cursor)
  return match?.[1] && match[2] ? { createdAtMicros: match[1], id: match[2] } : null
}
