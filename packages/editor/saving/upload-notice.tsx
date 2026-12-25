import { useState } from 'react'

import { Button } from '../button'
import { Notice } from '../panels/notice'
import { sendMessage } from '../utils/extension-api'
import type { UploadProblem, UploadResult } from './upload-to-web'

const TEXTS: Record<UploadProblem, { title: string; text: string }> = {
  'not-paired': { title: 'Connect this browser first', text: 'Then your recordings land in your library.' },
  rejected: { title: 'That didn’t save', text: 'Your plan has no room for this one.' },
  'too-large': { title: 'This one is too big to save online', text: 'You can still keep it as a file.' },
  network: { title: 'You’re offline', text: 'Your recording is still here. Try again when you’re back.' },
  other: { title: 'That didn’t save', text: 'Your recording is still here. Try once more.' },
}

interface UploadNoticeProps {
  result: UploadResult
  onRetry: () => void
  onClose: () => void
}

export function UploadNotice({ result, onRetry, onClose }: UploadNoticeProps) {
  const [isCopied, setCopied] = useState(false)

  if ('url' in result) {
    return (
      <Notice title="Saved" text="Anyone with the link can watch.">
        <Button tone="cobalt" onClick={() => window.open(result.url, '_blank', 'noopener')}>
          Open it
        </Button>
        <Button onClick={() => navigator.clipboard.writeText(result.url).then(() => setCopied(true))}>
          {isCopied ? 'Copied' : 'Copy link'}
        </Button>
      </Notice>
    )
  }

  const { title, text } = TEXTS[result.problem]
  return (
    <Notice title={title} text={result.reason ?? text}>
      {result.problem === 'not-paired' && (
        <Button tone="cobalt" onClick={() => void sendMessage({ type: 'start-pairing' })}>
          Connect
        </Button>
      )}
      {result.problem !== 'too-large' && result.problem !== 'rejected' && (
        <Button tone={result.problem === 'not-paired' ? 'fog' : 'cobalt'} onClick={onRetry}>
          Try again
        </Button>
      )}
      <Button onClick={onClose}>Never mind</Button>
    </Notice>
  )
}
