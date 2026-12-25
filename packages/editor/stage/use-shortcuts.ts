import { useEffect } from 'react'

import type { Edits } from '../state/use-edits'
import type { Player } from './use-player'

const SEEK_SECONDS = 5

/** Space plays, the arrows seek, and Ctrl or Cmd with Z undoes. A control that has the focus comes first. */
export function useShortcuts({ player, edits }: { player: Player; edits: Edits }) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented) return
      const { target, key } = event
      if (target instanceof HTMLElement && target.closest('input, [role="alertdialog"]')) return

      if (key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        if (edits.isBusy) return
        if (event.shiftKey) edits.redo()
        else edits.undo()
      } else if (key === ' ' && !(target instanceof HTMLElement && target.closest('button, a'))) {
        event.preventDefault()
        player.toggle()
      } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const now = player.video.current?.currentTime ?? 0
        player.seek(now + (key === 'ArrowLeft' ? -SEEK_SECONDS : SEEK_SECONDS))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [player, edits])
}
