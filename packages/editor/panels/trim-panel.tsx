import { Button } from '../button'
import { CutIcon, MuteIcon, UndoIcon } from '../icons'
import type { Player } from '../stage/use-player'
import { useEditorState } from '../state/editor-state'
import type { Edits } from '../state/use-edits'
import { PlayRow } from './play-row'
import { Timeline } from './timeline'

export function TrimPanel({ player, edits, canEdit }: { player: Player; edits: Edits; canEdit: boolean }) {
  const [state] = useEditorState()
  const { start, end, duration } = state
  const seconds = (end - start) * duration
  const isWhole = start === 0 && end === 1

  return (
    <section aria-label="Timeline" className="ed-panel">
      <PlayRow player={player} duration={duration}>
        {(edits.kinds.length > 0 || edits.canRedo) && (
          <>
            <Button
              aria-label="Undo"
              className="ed-button--round"
              disabled={edits.kinds.length === 0}
              onClick={edits.undo}
            >
              <UndoIcon />
            </Button>
            <Button aria-label="Redo" className="ed-button--round" disabled={!edits.canRedo} onClick={edits.redo}>
              <UndoIcon className="ed-mirrored" />
            </Button>
          </>
        )}
        <Button disabled={!canEdit} onClick={() => edits.start('mute', seconds, state.handleMute)}>
          <MuteIcon />
          Mute audio
        </Button>
        <Button
          disabled={!canEdit || isWhole}
          onClick={() => edits.start('cut', seconds, () => state.handleTrim(true))}
        >
          <CutIcon />
          Cut section
        </Button>
        <Button
          tone="ink"
          disabled={!canEdit || isWhole}
          onClick={() => edits.start('trim', seconds, () => state.handleTrim(false))}
        >
          Trim video
        </Button>
      </PlayRow>
      <Timeline player={player} />
    </section>
  )
}
