import * as AlertDialog from '@radix-ui/react-alert-dialog'

import { formatDuration } from '#/shared/format.ts'
import { Button } from '#/shared/ui/button.tsx'
import { DialogPanel, DialogText, DialogTitle } from '#/shared/ui/dialog-panel.tsx'
import type { MakeState } from './use-make-video.ts'

interface SaveDialogProps {
  state: MakeState
  seconds: number
  onCancel: () => void
  onRetry: () => void
}

export function SaveDialog({ state, seconds, onCancel, onRetry }: SaveDialogProps) {
  const what = state.name === 'making' ? state.what : 'video'

  return (
    <AlertDialog.Root open={state.name !== 'idle'} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogPanel>
        {state.name === 'failed' ? (
          <>
            <DialogTitle>
              That didn’t <em>work</em>
            </DialogTitle>
            <DialogText>Nothing changed, and your edits are still here.</DialogText>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={onCancel}>
                Never mind
              </Button>
              <Button tone="cobalt" className="flex-1" onClick={onRetry}>
                Try again
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogTitle>
              Making <em>your {what === 'gif' ? 'GIF' : 'video'}</em>
            </DialogTitle>
            <DialogText>{formatDuration(seconds)} long. Keep this tab open.</DialogText>
            <Progress percent={state.name === 'making' ? state.percent : 0} />
            <Button className="w-full" onClick={onCancel}>
              Cancel
            </Button>
          </>
        )}
      </DialogPanel>
    </AlertDialog.Root>
  )
}

function Progress({ percent }: { percent: number }) {
  return (
    <div className="mb-[22px] flex items-center gap-3 tabular-nums">
      <div
        role="progressbar"
        aria-label="Done"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-sky h-2.5 flex-1 overflow-hidden rounded-full"
      >
        <span className="bg-cobalt block h-full rounded-full" style={{ width: `${percent}%` }} />
      </div>
      {percent}%
    </div>
  )
}
