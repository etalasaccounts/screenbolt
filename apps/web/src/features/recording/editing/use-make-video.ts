import { useCallback, useEffect, useRef, useState } from 'react'

import { GLIDE_MS } from '#/shared/ui/progress-bar.tsx'
import { makeGif } from './make-gif.ts'
import type { OpenRecording } from './open-recording.ts'
import { saveEdit } from './save-edit.ts'
import { type Changes, hasChanges } from './use-edit-history.ts'

type Making = 'video' | 'webm' | 'gif'

export type MakeState =
  | { name: 'idle' }
  /** The percentage has fractions. */
  | { name: 'making'; what: Making; percent: number }
  | { name: 'failed' }

const idle: MakeState = { name: 'idle' }

/** Makes files from the recording and its changes, one at a time. */
export function useMakeVideo(recording: OpenRecording) {
  const [state, setState] = useState<MakeState>(idle)
  const running = useRef<AbortController | null>(null)
  const lastTry = useRef<() => void>(() => {})

  useEffect(() => () => running.current?.abort(), [])

  function make(what: Making, changes: Changes, onMade: (blob: Blob) => void) {
    const isReady = what === 'video' || (what === 'webm' && recording.blob.type.includes('webm'))
    if (isReady && !hasChanges(changes)) {
      onMade(recording.blob)
      return
    }
    const stop = new AbortController()
    running.current = stop
    lastTry.current = () => make(what, changes, onMade)
    setState({ name: 'making', what, percent: 0 })
    const input = {
      recording,
      edit: changes,
      signal: stop.signal,
      onProgress: (done: number) => {
        if (!stop.signal.aborted) setState({ name: 'making', what, percent: Math.min(99, done * 100) })
      },
    }
    const making =
      what === 'gif' ? makeGif(input) : saveEdit({ ...input, music: changes.music, isWebM: what === 'webm' })
    making.then(
      async (blob) => {
        if (stop.signal.aborted) return
        setState({ name: 'making', what, percent: 100 })
        // Otherwise the dialog goes away before the bar looks full.
        await new Promise((resolve) => setTimeout(resolve, GLIDE_MS))
        if (stop.signal.aborted) return
        setState(idle)
        onMade(blob)
      },
      (error: unknown) => {
        if (stop.signal.aborted) return
        console.error('The edited video was not made', error)
        setState({ name: 'failed' })
      },
    )
  }

  const cancel = useCallback(() => {
    running.current?.abort()
    setState(idle)
  }, [])

  return { state, make, retry: () => lastTry.current(), cancel }
}
