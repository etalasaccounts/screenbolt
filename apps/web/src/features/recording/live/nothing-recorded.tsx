import { useRef } from 'react'

import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'

export function NothingRecorded({ onClose, onRetry }: { onClose: () => void; onRetry: () => void }) {
  const isRetrying = useRef(false)

  return (
    <ConfirmDialog
      isOpen
      onClose={() => {
        // The dialog also closes after "Try again".
        if (!isRetrying.current) onClose()
      }}
      title={
        <>
          Nothing <em>was recorded</em>
        </>
      }
      text="Your browser didn’t send any video. Try once more, or use the Chrome extension."
      keepLabel="Close"
      confirmLabel="Try again"
      tone="ink"
      onConfirm={async () => {
        isRetrying.current = true
        onRetry()
      }}
    />
  )
}
