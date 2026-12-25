import { type ReactNode, useEffect, useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import type { Take } from '../recording-request.ts'
import { saveToComputer } from '../save-to-computer.ts'
import { Editor } from './editor.tsx'
import { type OpenRecording, openRecording } from './open-recording.ts'

interface EditorScreenProps {
  take: Take
  hasFullEditing: boolean
  onSave: (take: Take) => void
  /** The person leaves, and the recording goes away. */
  onDiscard: () => Promise<void>
}

type Opening =
  | { name: 'opening' }
  | { name: 'slow' }
  | { name: 'open'; recording: OpenRecording }
  | { name: 'too-long'; recording: OpenRecording }
  | { name: 'failed' }

/** The finished video is made in memory. */
const LONGEST_SECONDS = 60 * 60
const SLOW_MS = 15_000

const canMakeVideos = () => 'VideoEncoder' in window && 'AudioEncoder' in window

/** Fills the page between recording and saving. */
export function EditorScreen({ take, hasFullEditing, onSave, onDiscard }: EditorScreenProps) {
  const [opening, setOpening] = useState<Opening>({ name: 'opening' })
  const { blob } = take

  useEffect(() => {
    if (!canMakeVideos()) return
    let isCurrent = true
    let opened: OpenRecording | null = null
    const slow = setTimeout(() => setOpening({ name: 'slow' }), SLOW_MS)
    openRecording(blob)
      .then(
        (recording) => {
          opened = recording
          if (!isCurrent) recording?.close()
          else if (!recording) setOpening({ name: 'failed' })
          else if (recording.seconds > LONGEST_SECONDS) setOpening({ name: 'too-long', recording })
          else setOpening({ name: 'open', recording })
        },
        (error: unknown) => {
          console.error('The recording did not open in the editor', error)
          if (isCurrent) setOpening({ name: 'failed' })
        },
      )
      .finally(() => clearTimeout(slow))
    return () => {
      isCurrent = false
      clearTimeout(slow)
      opened?.close()
    }
  }, [blob])

  if (opening.name === 'open') {
    return (
      <Editor
        take={take}
        recording={opening.recording}
        hasFullEditing={hasFullEditing}
        onSave={onSave}
        onDiscard={onDiscard}
      />
    )
  }

  const saveAsItIs = (
    <Button tone="cobalt" size="lg" onClick={() => onSave(take)}>
      Save as it is
    </Button>
  )
  const saveRawFile = (
    <Button tone="white" size="lg" onClick={() => saveToComputer(blob, 'raw-recording')}>
      Save the raw file
    </Button>
  )

  if (!canMakeVideos()) {
    return (
      <Problem
        title={
          <>
            Update your browser <em>to edit</em>
          </>
        }
        text="You can still save it and share it as it is."
      >
        {saveAsItIs}
      </Problem>
    )
  }
  if (opening.name === 'too-long') {
    return (
      <Problem
        title={
          <>
            This one is too big <em>to edit here</em>
          </>
        }
        text="You can still save it and share it as it is."
      >
        {saveAsItIs}
        <Button tone="white" size="lg" onClick={() => setOpening({ name: 'open', recording: opening.recording })}>
          Try anyway
        </Button>
      </Problem>
    )
  }
  if (opening.name === 'failed') {
    return (
      <Problem
        title={
          <>
            We couldn’t <em>open this one</em>
          </>
        }
        text="You can still save it as it is, or keep the file on this computer."
      >
        {saveAsItIs}
        {saveRawFile}
      </Problem>
    )
  }
  return (
    <main className={page}>
      <div role="status" className="flex flex-col items-center">
        <Spinner className="border-t-cobalt size-[30px] border-[3px] border-[#d5dde2]" />
        <p className="mt-5 text-lg leading-[1.35]">Opening your recording</p>
        <p className="text-ash mt-1 mb-6 text-base">
          {opening.name === 'slow' ? 'This takes longer than usual.' : 'Long ones take a moment.'}
        </p>
      </div>
      {opening.name === 'slow' && saveRawFile}
    </main>
  )
}

const page =
  'bg-fog text-ink fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-y-auto px-5 text-center'

function Problem({ title, text, children }: { title: ReactNode; text: string; children: ReactNode }) {
  return (
    <main className={page}>
      <h1 className="serif-title text-[44px]">{title}</h1>
      <p className="text-ash mt-2.5 mb-6 text-base leading-[1.45]">{text}</p>
      <div className="flex flex-wrap justify-center gap-2">{children}</div>
    </main>
  )
}
