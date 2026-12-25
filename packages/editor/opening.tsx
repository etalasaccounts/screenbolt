import { useEffect, useState } from 'react'

import { Button } from './button'
import { useHost } from './host'
import { downloadRawFile } from './saving/download-raw-file'
import { useEditorState } from './state/editor-state'
import { sendMessage } from './utils/extension-api'

const SLOW_AFTER_MS = 15_000

export function Opening() {
  const [{ processingProgress, chunkCount, chunkIndex }] = useEditorState()
  const [isSlow, setSlow] = useState(false)
  const percent = processingProgress || (chunkCount > 0 ? (chunkIndex / chunkCount) * 100 : 0)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <main className="ed-message" role="status">
      <span className="ed-spinner" />
      <p className="ed-notice-title">
        Opening your recording{percent > 0 && `, ${Math.min(100, Math.round(percent))}%`}
        <span>{isSlow ? 'This takes longer than usual.' : 'Long ones take a moment.'}</span>
      </p>
      {isSlow && <WaysToGetItBack />}
    </main>
  )
}

export function CouldNotOpen() {
  return (
    <main className="ed-message" role="alert">
      <h1>
        We couldn’t <em>open this one</em>
      </h1>
      <p>Your recording may still be on this computer. Try to get it back.</p>
      <WaysToGetItBack />
    </main>
  )
}

function WaysToGetItBack() {
  const [state] = useEditorState()
  const isExtension = useHost().takeOver === null

  return (
    <div className="ed-row">
      {isExtension && (
        <Button tone="cobalt" onClick={() => void sendMessage({ type: 'restore-recording' })}>
          Try to get it back
        </Button>
      )}
      <Button tone={isExtension ? 'white' : 'cobalt'} onClick={() => void downloadRawFile(state)}>
        Save the raw file
      </Button>
    </div>
  )
}
