import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useState } from 'react'

import { formatDuration } from '#/shared/format.ts'
import { Button } from '#/shared/ui/button.tsx'
import { DialogPanel, DialogText, DialogTitle } from '#/shared/ui/dialog-panel.tsx'
import { CountingPercent, ProgressBar } from '#/shared/ui/progress-bar.tsx'
import type { MakeState } from './use-make-video.ts'

interface SaveDialogProps {
  state: MakeState
  seconds: number
  onCancel: () => void
  onRetry: () => void
}

export function SaveDialog({ state, seconds, onCancel, onRetry }: SaveDialogProps) {
  // The dialog still shows its last words while it fades out.
  const [shown, setShown] = useState(state)
  if (state.name !== 'idle' && state !== shown) setShown(state)
  const what = shown.name === 'making' ? shown.what : 'video'
  const percent = shown.name === 'making' ? shown.percent : 0

  return (
    <AlertDialog.Root open={state.name !== 'idle'} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogPanel>
        {shown.name === 'failed' ? (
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
            <div className="mb-[22px] flex items-center gap-3">
              <ProgressBar label="Done" percent={percent} className="bg-sky flex-1" />
              {/* Wide enough for 100%, so that the bar keeps its length. */}
              <span className="min-w-[4.5ch] text-right">
                <CountingPercent percent={percent} />
              </span>
            </div>
            <Button className="w-full" onClick={onCancel}>
              Cancel
            </Button>
          </>
        )}
      </DialogPanel>
    </AlertDialog.Root>
  )
}
