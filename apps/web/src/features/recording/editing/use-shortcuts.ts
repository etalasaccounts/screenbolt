import { useEffect } from 'react'

const SKIP_SECONDS = 5

interface Shortcuts {
  undo: () => void
  redo: () => void
  togglePlaying: () => void
  skip: (seconds: number) => void
  isOff: boolean
}

/** The space bar plays and pauses, and the arrows skip. Ctrl+Z or Cmd+Z takes a change back, and with Shift brings it again. */
export function useShortcuts({ undo, redo, togglePlaying, skip, isOff }: Shortcuts) {
  useEffect(() => {
    if (isOff) return
    const press = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      // On a button or a link, the space bar already presses it.
      const isOnControl = event.target instanceof Element && event.target.closest('button, a, input:not([type=range])')
      if (event.key === ' ' && !isOnControl) {
        event.preventDefault()
        togglePlaying()
      }
      // A handle, the crop area and the volume use these keys themselves.
      const isPosition = event.target instanceof Element && event.target.matches('[data-position]')
      const isElsewhere = !(event.target instanceof Element && event.target.closest('button, a, input, [role=slider]'))
      const seconds = { ArrowLeft: -SKIP_SECONDS, ArrowRight: SKIP_SECONDS }[event.key]
      if (seconds && (isPosition || isElsewhere)) {
        event.preventDefault()
        skip(seconds)
      }
    }
    document.addEventListener('keydown', press)
    return () => document.removeEventListener('keydown', press)
  }, [undo, redo, togglePlaying, skip, isOff])
}
