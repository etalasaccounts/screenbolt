import { useCallback, useEffect, useRef, useState } from 'react'

import type { Take } from '../recording-request.ts'
import { keptParts, lengthOf } from './edit.ts'
import type { OpenRecording } from './open-recording.ts'
import { saveEdit } from './save-edit.ts'
import { type Changes, hasChanges } from './use-edit-history.ts'

export type SaveState = { name: 'idle' } | { name: 'saving'; percent: number } | { name: 'failed' }

const idle: SaveState = { name: 'idle' }

interface SaveEditOptions {
  take: Take
  recording: OpenRecording
  onSave: (take: Take) => void
}

export function useSaveEdit({ take, recording, onSave }: SaveEditOptions) {
  const [state, setState] = useState<SaveState>(idle)
  const running = useRef<AbortController | null>(null)

  useEffect(() => () => running.current?.abort(), [])

  async function start(changes: Changes) {
    if (!hasChanges(changes)) {
      onSave(take)
      return
    }
    const stop = new AbortController()
    running.current = stop
    setState({ name: 'saving', percent: 0 })
    try {
      const blob = await saveEdit({
        recording,
        edit: changes,
        music: changes.music,
        signal: stop.signal,
        onProgress: (done) => {
          if (!stop.signal.aborted) setState({ name: 'saving', percent: Math.min(99, Math.floor(done * 100)) })
        },
      })
      if (stop.signal.aborted) return
      onSave({ ...take, blob, seconds: lengthOf(keptParts(changes.cuts, recording.seconds)) })
    } catch (error) {
      if (stop.signal.aborted) return
      console.error('The edited video was not made', error)
      setState({ name: 'failed' })
    }
  }

  const cancel = useCallback(() => {
    running.current?.abort()
    setState(idle)
  }, [])

  return { state, start, cancel }
}
