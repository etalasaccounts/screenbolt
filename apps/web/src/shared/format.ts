export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0 || !Number.isFinite(seconds)) return '0:00'
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remainingSeconds = total % 60
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`
  }
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}

/** "5 minutes" or "2 hours", for the limit of a plan. */
export function formatLength(seconds: number): string {
  const [amount, unit] = seconds >= 7200 ? [seconds / 3600, 'hours'] : [seconds / 60, 'minutes']
  return `${amount} ${unit}`
}

/** "Dec 23", with the year when it is another one. */
export function formatShortDate(date: string, now = Date.now()): string {
  const day = new Date(date)
  const isThisYear = day.getFullYear() === new Date(now).getFullYear()
  return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(!isThisYear && { year: 'numeric' }) })
}

/** "Dec 25, 2026, 8 16 AM", without the colon that a file name cannot have. */
export function formatMoment(date: Date): string {
  return date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }).replace(':', ' ')
}

/** "January 23". In UTC, so that the server and the browser write the same day. */
export function formatDay(date: string): string {
  return new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })
}

/** "January 23, 2027" */
export function formatDayAndYear(date: string): string {
  return new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })
}

export function getUserInitials(name: string | null | undefined): string {
  if (!name) return '?'
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
