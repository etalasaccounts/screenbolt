import type { TimeSaved } from './use-videos.ts'

/** Short recordings are common at first, so seconds are not rounded down to "0 min". */
function formatSaved(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} s`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const rest = minutes % 60
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ''}`
}

/** Hidden until someone other than the owner watched something, because before that it says nothing. */
export function TimeSavedLine({ timeSaved }: { timeSaved: TimeSaved }) {
  if (timeSaved.seconds <= 0) return null

  return (
    <p
      className="text-ash mt-3 flex flex-wrap items-center gap-2 text-base leading-[1.4]"
      title="An estimate: the length of each video times the people who watched it, without you."
    >
      <span className="bg-leaf text-ink rounded-full px-3 py-1">{formatSaved(timeSaved.seconds)}</span>
      of meetings saved in the last {Math.round(timeSaved.windowDays / 30)} months
    </p>
  )
}
