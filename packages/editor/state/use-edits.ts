import { useLayoutEffect, useRef, useState } from 'react'

import { EDIT_TEXTS, type EditKind } from '../logic/edits'
import { useEditorState } from './editor-state'

interface Edit {
  kind: EditKind
  before: Blob
  after: Blob
}

interface Operation {
  kind: EditKind
  /** How long the piece is that the edit is about. */
  seconds: number
  run: () => void
}

/**
 * The edit that is being made, and the ones before it.
 *
 * ContentState makes the edits and puts the new video in `blob`. This keeps each video from before,
 * so every kind of edit can be undone in the same way.
 */
export function useEdits() {
  const [state, setState] = useEditorState()
  const [operation, setOperation] = useState<Operation | null>(null)
  const [edits, setEdits] = useState<Edit[]>([])
  const [undone, setUndone] = useState<Edit[]>([])
  const shown = useRef(state.blob)
  const { blob, isFfmpegRunning } = state

  // Before the browser paints, or the page would show for a moment that the edit failed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Only a new video ends an edit.
  useLayoutEffect(() => {
    const before = shown.current
    shown.current = blob
    if (!operation || !before || !blob || before === blob) return
    const edit = { kind: operation.kind, before, after: blob }
    setEdits((previous) => [...previous, edit])
    setUndone([])
    setOperation(null)
    setState({ mode: 'player', noffmpeg: false })
    state.openToast?.(EDIT_TEXTS[edit.kind].done, () => {
      setEdits((previous) => previous.filter((other) => other !== edit))
      setUndone([edit])
      show(edit.before)
    })
  }, [blob])

  function show(video: Blob | null) {
    // Without this the change counts as a new edit.
    shown.current = video
    // The stage reads the length and the size from the video itself.
    setState({ blob: video, start: 0, end: 1, mode: 'player', hasBeenEdited: video !== state.originalBlob })
  }

  function start(kind: EditKind, seconds: number, run: () => void) {
    setOperation({ kind, seconds, run })
    setState({ noffmpeg: false })
    run()
  }

  function forget() {
    setOperation(null)
    setState({ editErrorType: null, noffmpeg: false })
  }

  return {
    operation,
    isBusy: operation !== null && isFfmpegRunning,
    hasFailed: operation !== null && !isFfmpegRunning,
    kinds: edits.map(({ kind }) => kind),
    canRedo: undone.length > 0,
    start,
    retry: () => operation && start(operation.kind, operation.seconds, operation.run),
    forget,
    cancel() {
      state.cancelEditOp()
      forget()
    },
    undo() {
      const last = edits.at(-1)
      if (!last) return
      setEdits(edits.slice(0, -1))
      setUndone([last, ...undone])
      show(last.before)
    },
    redo() {
      const [next, ...others] = undone
      if (!next) return
      setUndone(others)
      setEdits([...edits, next])
      show(next.after)
    },
    undoAll() {
      setEdits([])
      setUndone([])
      show(state.originalBlob ?? edits[0]?.before ?? state.blob)
    },
  }
}

export type Edits = ReturnType<typeof useEdits>
