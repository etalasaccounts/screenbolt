import { Button } from '../button'
import { EDIT_TEXTS } from '../logic/edits'
import { formatTime } from '../logic/format-time'
import { useEditorState } from '../state/editor-state'
import type { Edits } from '../state/use-edits'
import { Notice } from './notice'

export function BusyNotice({ edits }: { edits: Edits }) {
  if (!edits.operation) return null
  const { kind, seconds } = edits.operation
  const length = kind === 'cut' || kind === 'trim' || kind === 'mute' ? ` ${formatTime(seconds)}` : ''

  return (
    <Notice title={`${EDIT_TEXTS[kind].busy}${length}`} text="Your original stays safe until you save.">
      <Button onClick={edits.cancel}>Cancel</Button>
    </Notice>
  )
}

export function FailedNotice({ edits }: { edits: Edits }) {
  const [{ editErrorType }] = useEditorState()
  if (!edits.operation) return null
  const { failed, advice } = EDIT_TEXTS[edits.operation.kind]
  const reasons = {
    timeout: ['That took too long', 'Nothing changed. Try a shorter piece.'],
    'too-long': ['This one is too long for that', 'Trim it first, then try again.'],
    'audio-too-large': ['That audio file is too big', 'Try a shorter one.'],
  } as const
  const [title, text] =
    editErrorType && editErrorType in reasons
      ? reasons[editErrorType as keyof typeof reasons]
      : [failed, `Nothing changed. ${advice}`]

  return (
    <Notice title={title} text={text}>
      {editErrorType !== 'audio-too-large' && editErrorType !== 'too-long' && (
        <Button tone="cobalt" onClick={edits.retry}>
          Try again
        </Button>
      )}
      <Button onClick={edits.forget}>Never mind</Button>
    </Notice>
  )
}
