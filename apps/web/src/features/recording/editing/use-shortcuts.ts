import { useEffect } from 'react'

interface Shortcuts {
  undo: () => void
  redo: () => void
  togglePlaying: () => void
  isOff: boolean
}

/** The space bar plays and pauses. Ctrl+Z or Cmd+Z takes a change back, and with Shift brings it again. */
export function useShortcuts({ undo, redo, togglePlaying, isOff }: Shortcuts) {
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
    }
    document.addEventListener('keydown', press)
    return () => document.removeEventListener('keydown', press)
  }, [undo, redo, togglePlaying, isOff])
}
