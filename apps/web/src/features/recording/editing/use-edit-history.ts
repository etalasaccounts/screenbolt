import { useCallback, useState } from 'react'

import { type Edit, isUntouched, untouched } from './edit.ts'
import type { Music } from './mix-result.ts'

/** Everything that the person can take back. */
export interface Changes extends Edit {
  music: Music | null
}

interface Step {
  changes: Changes
  /** What made it. The steps of one slide of the volume count as one. */
  slide: string | null
}

interface History {
  past: readonly Step[]
  now: Step
  future: readonly Step[]
}

const start: History = { past: [], now: { changes: { ...untouched, music: null }, slide: null }, future: [] }

export function hasChanges(changes: Changes): boolean {
  return !isUntouched(changes) || changes.music !== null
}

/** The changes so far, with a way back and forth. */
export function useEditHistory() {
  const [history, setHistory] = useState(start)

  const change = useCallback((next: Partial<Changes>, slide: string | null = null) => {
    setHistory(({ past, now }) => {
      const step = { changes: { ...now.changes, ...next }, slide }
      const isSameSlide = slide !== null && slide === now.slide
      return { past: isSameSlide ? past : [...past, now], now: step, future: [] }
    })
  }, [])

  const undo = useCallback(() => {
    setHistory(({ past, now, future }) => {
      const previous = past.at(-1)
      return previous ? { past: past.slice(0, -1), now: previous, future: [now, ...future] } : { past, now, future }
    })
  }, [])

  const redo = useCallback(() => {
    setHistory(({ past, now, future }) => {
      const [next, ...later] = future
      return next ? { past: [...past, now], now: next, future: later } : { past, now, future }
    })
  }, [])

  return {
    changes: history.now.changes,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    change,
    undo,
    redo,
    reset: useCallback(() => setHistory(start), []),
  }
}
