import { useEffect, useRef, useState } from 'react'

import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import type { Take } from '../recording-request.ts'

interface EditingViewProps {
  blob: Blob
  hasFullEditing: boolean
  onSave: (take: Take) => void
  onDiscard: () => Promise<void>
}

/**
 * Shows the editor that the extension also uses. It stands in a frame, because its styles are made
 * for a whole page and would change ours. The two talk with messages: see editor-frame-client.tsx.
 */
export function EditingView({ blob, hasFullEditing, onSave, onDiscard }: EditingViewProps) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [isReady, setReady] = useState(false)
  const [isLeaving, setLeaving] = useState(false)

  useEffect(() => {
    function onMessage({ origin, source, data }: MessageEvent) {
      if (origin !== window.location.origin || source !== frameRef.current?.contentWindow) return
      if (data?.type === 'screenbolt-editor-ready') {
        frameRef.current?.contentWindow?.postMessage({ type: 'screenbolt-editor-init', blob }, window.location.origin)
        setReady(true)
      }
      if (data?.type === 'screenbolt-editor-save') {
        onSave({ blob: data.blob, seconds: data.seconds, title: data.title })
      }
      if (data?.type === 'screenbolt-editor-discard') setLeaving(true)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [blob, onSave])

  useEffect(() => {
    if (!isReady) return
    const message = { type: 'screenbolt-editor-plan', hasFullEditing }
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin)
  }, [isReady, hasFullEditing])

  return (
    <div className="bg-fog fixed inset-0 z-[70]">
      <iframe ref={frameRef} src="/record/editor-frame" title="Video editor" className="size-full border-0" />
      {!isReady && (
        <div
          role="status"
          className="bg-fog text-ink absolute inset-0 flex flex-col items-center justify-center text-center"
        >
          <Spinner className="border-t-cobalt size-[30px] border-[3px] border-[#d5dde2]" />
          <p className="mt-5 text-lg leading-[1.35]">Opening your recording</p>
          <p className="text-ash mt-1 text-base">Long ones take a moment.</p>
        </div>
      )}
      <ConfirmDialog
        isOpen={isLeaving}
        onClose={() => setLeaving(false)}
        title={
          <>
            Leave <em>without saving?</em>
          </>
        }
        text="This recording is only on this computer. Leaving deletes it."
        keepLabel="Stay"
        confirmLabel="Delete it"
        onConfirm={onDiscard}
      />
    </div>
  )
}
