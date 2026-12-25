import { createContext, lazy, type ReactNode, Suspense, useContext, useMemo, useState } from 'react'

import type { RecordingRequest } from './recording-request.ts'

// Loads when someone opens it. This provider is on every page, also for visitors.
const RecorderFlow = lazy(() => import('./recorder-flow.tsx'))

interface Recording {
  isOpen: boolean
  /** Does nothing while a recording is going on. */
  open: (request: RecordingRequest) => void
}

const RecordingContext = createContext<Recording | null>(null)

export function useRecording(): Recording {
  const recording = useContext(RecordingContext)
  if (!recording) throw new Error('useRecording must be used inside RecordingProvider')
  return recording
}

/** Holds the recorder above every page, so that a recording goes on when the person opens another one. */
export function RecordingProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<RecordingRequest | null>(null)
  const value = useMemo<Recording>(
    () => ({
      isOpen: request !== null,
      open: (next) => setRequest((current) => current ?? next),
    }),
    [request],
  )

  return (
    <RecordingContext value={value}>
      {children}
      {request && (
        <Suspense>
          <RecorderFlow request={request} onClose={() => setRequest(null)} />
        </Suspense>
      )}
    </RecordingContext>
  )
}
