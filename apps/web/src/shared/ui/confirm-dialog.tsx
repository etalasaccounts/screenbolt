import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { type ReactNode, useState } from 'react'

import { Button } from './button.tsx'
import { DialogPanel, DialogText, DialogTitle } from './dialog-panel.tsx'

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  /** Put the last words in <em>. */
  title: ReactNode
  text: string
  keepLabel: string
  confirmLabel: string
  tone?: 'danger' | 'ink'
  /** The dialog closes when this is done. It reports its own failure. */
  onConfirm: () => Promise<void>
}

/** Asks before something that is hard to take back. */
export function ConfirmDialog({
  isOpen,
  onClose,
  title,
  text,
  keepLabel,
  confirmLabel,
  tone = 'danger',
  onConfirm,
}: ConfirmDialogProps) {
  const [isBusy, setBusy] = useState(false)

  async function confirm() {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
      onClose()
    }
  }

  return (
    <AlertDialog.Root open={isOpen} onOpenChange={(open) => !open && !isBusy && onClose()}>
      <DialogPanel>
        <DialogTitle>{title}</DialogTitle>
        <DialogText>{text}</DialogText>
        <div className="flex gap-2">
          <AlertDialog.Cancel asChild>
            <Button disabled={isBusy} className="flex-1">
              {keepLabel}
            </Button>
          </AlertDialog.Cancel>
          <Button tone={tone} disabled={isBusy} onClick={confirm} className="flex-1">
            {confirmLabel}
          </Button>
        </div>
      </DialogPanel>
    </AlertDialog.Root>
  )
}
