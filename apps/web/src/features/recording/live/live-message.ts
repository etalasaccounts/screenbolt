/** People get a warning this long before the end. */
const WARNING_SECONDS = 30

interface Live {
  elapsedMs: number
  isPaused: boolean
  isMuted: boolean
  isOnline: boolean
  maxSeconds: number | null
  planName: string
}

/** The one line above the controls. The end of the recording matters most, because it comes by itself. */
export function liveMessage({ elapsedMs, isPaused, isMuted, isOnline, maxSeconds, planName }: Live): string | null {
  const left = maxSeconds === null ? null : Math.max(0, Math.ceil(maxSeconds - elapsedMs / 1000))
  if (left !== null && left <= WARNING_SECONDS) {
    return `${left} ${left === 1 ? 'second' : 'seconds'} left on ${planName}`
  }
  if (isPaused) return 'Paused. Nobody sees this part.'
  if (isMuted) return 'You’re muted'
  if (!isOnline) return 'You’re offline. Keep going, recording doesn’t need it.'
  return null
}
