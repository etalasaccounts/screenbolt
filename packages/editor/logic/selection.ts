const SHORTEST_SECONDS = 0.5

/** Where a handle of the timeline may go. The two never meet, so a piece is at least half a second. */
export function moveHandle(
  handle: 'start' | 'end',
  position: number,
  { start, end, duration }: { start: number; end: number; duration: number },
): number {
  const shortest = duration > 0 ? Math.min(SHORTEST_SECONDS / duration, 0.5) : 0.02
  return handle === 'start'
    ? Math.max(0, Math.min(position, end - shortest))
    : Math.min(1, Math.max(position, start + shortest))
}
