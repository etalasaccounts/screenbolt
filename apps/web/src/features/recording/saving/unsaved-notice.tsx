import { useEffect, useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { HistoryIcon } from '../icons.tsx'
import { findUnsaved, forgetRecording, type UnsavedRecording } from './unsaved-recordings.ts'

interface UnsavedNoticeProps {
  viewerId: string
  /** The recorder is open, and may be saving this one. */
  isRecording: boolean
  onKeep: (unsaved: UnsavedRecording) => void
}

/** Offers a recording that a crash or a closed tab left behind in this browser. */
export function UnsavedNotice({ viewerId, isRecording, onKeep }: UnsavedNoticeProps) {
  const [unsaved, setUnsaved] = useState<UnsavedRecording | null>(null)
  const [isDeleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!isRecording) void findUnsaved(viewerId).then(setUnsaved)
  }, [viewerId, isRecording])

  if (!unsaved || isRecording) return null

  return (
    <section className="bg-sky mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[28px] p-4 md:pl-5">
      <span className="flex size-11 flex-none items-center justify-center rounded-full bg-white">
        <HistoryIcon width={20} height={20} />
      </span>
      <div className="min-w-0 flex-1 basis-56 leading-[1.4]">
        <h2 className="text-[17px]">You left this behind</h2>
        <p className="text-ash text-base">
          A recording of {lengthOf(unsaved.seconds)}, from {timeOf(unsaved.createdAt)}. Want to keep it?
        </p>
      </div>
      <div className="flex gap-2">
        <Button tone="cobalt" onClick={() => onKeep(unsaved)}>
          Keep it
        </Button>
        <Button tone="white" onClick={() => setDeleting(true)}>
          Delete it
        </Button>
      </div>
      <ConfirmDialog
        isOpen={isDeleting}
        onClose={() => setDeleting(false)}
        title={
          <>
            Delete <em>this recording?</em>
          </>
        }
        text="It’s only in this browser, so you can’t get it back."
        keepLabel="Keep it"
        confirmLabel="Delete"
        onConfirm={async () => {
          await forgetRecording(unsaved.id)
          setUnsaved(await findUnsaved(viewerId))
        }}
      />
    </section>
  )
}

function lengthOf(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const rest = Math.round(seconds % 60)
  if (minutes === 0) return `${rest} ${rest === 1 ? 'second' : 'seconds'}`
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ${rest}`
}

function timeOf(date: Date): string {
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}
