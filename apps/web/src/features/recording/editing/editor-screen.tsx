import { useEffect, useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import type { Take } from '../recording-request.ts'
import { Editor } from './editor.tsx'
import { type OpenRecording, openRecording } from './open-recording.ts'

interface EditorScreenProps {
  take: Take
  canAddAudio: boolean
  onSave: (take: Take) => void
  /** The person leaves, and the recording goes away. */
  onDiscard: () => Promise<void>
}

type Opening = { name: 'opening' } | { name: 'open'; recording: OpenRecording } | { name: 'failed' }

/** Fills the page between recording and saving. */
export function EditorScreen({ take, canAddAudio, onSave, onDiscard }: EditorScreenProps) {
  const [opening, setOpening] = useState<Opening>({ name: 'opening' })
  const { blob } = take

  useEffect(() => {
    let isCurrent = true
    let opened: OpenRecording | null = null
    openRecording(blob).then(
      (recording) => {
        opened = recording
        if (!isCurrent) recording?.close()
        else setOpening(recording ? { name: 'open', recording } : { name: 'failed' })
      },
      (error: unknown) => {
        console.error('The recording did not open in the editor', error)
        if (isCurrent) setOpening({ name: 'failed' })
      },
    )
    return () => {
      isCurrent = false
      opened?.close()
    }
  }, [blob])

  if (opening.name === 'open') {
    return (
      <Editor
        take={take}
        recording={opening.recording}
        canAddAudio={canAddAudio}
        onSave={onSave}
        onDiscard={onDiscard}
      />
    )
  }

  return (
    <main className="bg-fog text-ink fixed inset-0 z-[80] flex flex-col items-center justify-center px-5 text-center">
      {opening.name === 'opening' ? (
        <div role="status" className="flex flex-col items-center">
          <Spinner className="border-t-cobalt size-[30px] border-[3px] border-[#d5dde2]" />
          <p className="mt-5 text-lg leading-[1.35]">Opening your recording</p>
          <p className="text-ash mt-1 text-base">Long ones take a moment.</p>
        </div>
      ) : (
        <>
          <h1 className="serif-title text-[44px]">
            We couldn’t <em>open this one</em>
          </h1>
          <p className="text-ash mt-2.5 mb-6 text-base leading-[1.45]">You can still save it and share it as it is.</p>
          <Button tone="cobalt" size="lg" onClick={() => onSave(take)}>
            Save as it is
          </Button>
        </>
      )}
    </main>
  )
}
