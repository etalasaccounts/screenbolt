import { lazy, Suspense, useEffect, useState } from 'react'

// packages/editor pulls in plyr-react, which touches `document` when the module
// loads, so it cannot be imported on the server. It renders only after the
// parent page has handed over a recording, which never happens on the server.
const SharedEditor = lazy(() => import('./shared-editor').then((m) => ({ default: m.SharedEditor })))

// Handshake with the parent page (src/features/recording/editor/editing-view.tsx):
// announce readiness, then wait for the parent to hand over the just-
// finished recording as a real Blob (structured-cloneable via postMessage,
// so no blob: URL lifetime juggling across documents). Origin-checked both
// ways since this is a same-origin-only handoff.
export function EditorFrameClient() {
  const [blob, setBlob] = useState<Blob | null>(null)

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return
      if (event.data?.type === 'screenbolt-editor-init' && event.data.blob instanceof Blob) {
        setBlob(event.data.blob)
      }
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
        onUploaded={(video) => {
          // Terminal action -- leave the SPA/iframe entirely rather than try
          // to thread a client-side router navigation across the iframe
          // boundary.
          if (window.top) window.top.location.href = `/watch/${video.id}`
        }}
      />
    </Suspense>
  )
}
