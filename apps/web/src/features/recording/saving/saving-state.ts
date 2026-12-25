import { ApiClientError } from '#/shared/http/api-fetch.ts'
import type { RecordingUsage } from '../recording-request.ts'

export type Problem = 'failed' | 'logged-out' | 'no-room' | 'too-long'

/** Seconds over what the plan allows. The server rounds the same way. */
export function secondsOver(seconds: number, usage: RecordingUsage | null): number {
  if (!usage || usage.maxSeconds === null) return 0
  return Math.max(0, Math.round(seconds) - usage.maxSeconds)
}

/** What stands in the way. `usage` is loaded after the failure, because the server does not say which limit it was. */
export function problemOf(error: unknown, seconds: number, usage: RecordingUsage | null): Problem {
  const status = error instanceof ApiClientError ? error.status : 0
  if (status === 401) return 'logged-out'
  if (secondsOver(seconds, usage) > 0) return 'too-long'
  if (usage && usage.maxVideos !== null && usage.videoCount >= usage.maxVideos) return 'no-room'
  return 'failed'
}

/** "about a minute", from how long the first part took. Null while that is a guess. */
export function timeLeft(percent: number, elapsedMs: number): string | null {
  if (percent < 5 || elapsedMs < 2000) return null
  const seconds = ((elapsedMs / percent) * (100 - percent)) / 1000
  if (seconds < 45) return 'less than a minute'
  if (seconds < 90) return 'about a minute'
  return `about ${Math.round(seconds / 60)} minutes`
}
