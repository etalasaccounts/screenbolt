import { lazy, Suspense, useEffect, useState } from 'react'

// packages/editor needs the browser's own video tools, so it cannot be imported on the server. It renders only after the
// parent page has handed over a recording, which never happens on the server.
const SharedEditor = lazy(() => import('./shared-editor.tsx').then((m) => ({ default: m.SharedEditor })))

// Handshake with the parent page (src/features/recording/editor/editing-view.tsx):
// announce readiness, then wait for the parent to hand over the just-
// finished recording as a real Blob (structured-cloneable via postMessage,
// so no blob: URL lifetime juggling across documents). Origin-checked both
// ways since this is a same-origin-only handoff.
export function EditorFrameClient() {
  const [blob, setBlob] = useState<Blob | null>(null)
  const [hasFullEditing, setCanAddAudio] = useState(true)

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return
      if (event.data?.type === 'screenbolt-editor-init' && event.data.blob instanceof Blob) {
        setBlob(event.data.blob)
      }
      if (event.data?.type === 'screenbolt-editor-plan') setCanAddAudio(event.data.hasFullEditing === true)
    }
    window.addEventListener('message', onMessage)
    window.parent.postMessage({ type: 'screenbolt-editor-ready' }, window.location.origin)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  if (!blob) return null

  return (
    <Suspense fallback={null}>
      <SharedEditor
        blob={blob}
        hasFullEditing={hasFullEditing}
        onSave={(take) =>
          window.parent.postMessage({ type: 'screenbolt-editor-save', ...take }, window.location.origin)
        }
      />
    </Suspense>
  )
}
