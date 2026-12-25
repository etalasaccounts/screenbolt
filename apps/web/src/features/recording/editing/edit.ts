/** A stretch of the recording, in seconds from its start. */
export interface Range {
  start: number
  end: number
}

/** A part of the picture, in pixels of the recording. */
export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Everything the person changed. The recording itself stays as it is until they save.
 * All times are times in the recording, so that a later cut never moves an earlier change.
 */
export interface Edit {
  cuts: readonly Range[]
  mutes: readonly Range[]
  crop: Box | null
}

export const untouched: Edit = { cuts: [], mutes: [], crop: null }

/** A shorter selection is a slip of the hand, and too short to grab on the timeline. */
export const SHORTEST_SECONDS = 0.5

/** A result shorter than this is no video. */
const NOTHING_SECONDS = 0.1

export function isUntouched(edit: Edit): boolean {
  return edit.cuts.length === 0 && edit.mutes.length === 0 && edit.crop === null
}

export function lengthOf(ranges: readonly Range[]): number {
  return ranges.reduce((total, range) => total + range.end - range.start, 0)
}

/** Adds a range. Ranges that touch become one, and the result is in order. */
export function addRange(ranges: readonly Range[], added: Range): Range[] {
  const sorted = [...ranges, added].filter(({ start, end }) => end > start).sort((a, b) => a.start - b.start)
  const joined: Range[] = []
  for (const range of sorted) {
    const last = joined.at(-1)
    if (last && range.start <= last.end) joined[joined.length - 1] = { ...last, end: Math.max(last.end, range.end) }
    else joined.push(range)
  }
  return joined
}

export function removeRange(ranges: readonly Range[], removed: Range): Range[] {
  return ranges
    .flatMap(({ start, end }) => [
      { start, end: Math.min(end, removed.start) },
      { start: Math.max(start, removed.end), end },
    ])
    .filter(({ start, end }) => end > start)
}

/** What is left of the recording, in order. */
export function keptParts(cuts: readonly Range[], seconds: number): Range[] {
  return cuts.reduce<Range[]>((parts, cut) => removeRange(parts, cut), [{ start: 0, end: seconds }])
}

/** Null when nearly nothing would be left. */
export function cutOut(edit: Edit, range: Range, seconds: number): Edit | null {
  const cuts = addRange(edit.cuts, range)
  return lengthOf(keptParts(cuts, seconds)) < NOTHING_SECONDS ? null : { ...edit, cuts }
}

/** Cuts away everything before and after the range. Null when nearly nothing would be left. */
export function keepOnly(edit: Edit, range: Range, seconds: number): Edit | null {
  const cuts = addRange(addRange(edit.cuts, { start: 0, end: range.start }), { start: range.end, end: seconds })
  return lengthOf(keptParts(cuts, seconds)) < NOTHING_SECONDS ? null : { ...edit, cuts }
}

export function isInside(ranges: readonly Range[], seconds: number): boolean {
  return ranges.some(({ start, end }) => seconds >= start && seconds < end)
}

/** True when nothing of the range is outside the others, except for rounding. */
export function isCovered(by: readonly Range[], range: Range): boolean {
  return lengthOf(by.reduce<Range[]>((left, other) => removeRange(left, other), [range])) < 0.01
}

/** Where a moment of the result is in the recording. */
export function toRecordingTime(parts: readonly Range[], resultSeconds: number): number {
  let left = Math.max(0, resultSeconds)
  for (const { start, end } of parts) {
    if (left < end - start) return start + left
    left -= end - start
  }
  return parts.at(-1)?.end ?? 0
}

/** Where a moment of the recording is in the result. A moment that was cut out gives the place of the cut. */
export function toResultTime(parts: readonly Range[], recordingSeconds: number): number {
  return parts.reduce(
    (total, { start, end }) => total + Math.min(Math.max(recordingSeconds - start, 0), end - start),
    0,
  )
}

/** The same ranges, placed in the result. */
export function toResultRanges(parts: readonly Range[], ranges: readonly Range[]): Range[] {
  return ranges
    .map(({ start, end }) => ({ start: toResultTime(parts, start), end: toResultTime(parts, end) }))
    .filter(({ start, end }) => end > start)
}

/** Fits the box inside the picture. Video encoders need an even width and height. */
export function fitBox(box: Box, picture: { width: number; height: number }): Box {
  const even = (value: number) => Math.floor(value / 2) * 2
  const x = Math.round(Math.min(Math.max(box.x, 0), Math.max(picture.width - 2, 0)))
  const y = Math.round(Math.min(Math.max(box.y, 0), Math.max(picture.height - 2, 0)))
  return {
    x,
    y,
    width: Math.max(2, even(Math.min(Math.round(box.width), picture.width - x))),
    height: Math.max(2, even(Math.min(Math.round(box.height), picture.height - y))),
  }
}
