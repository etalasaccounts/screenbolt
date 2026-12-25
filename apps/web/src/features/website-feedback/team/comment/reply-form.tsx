import { type FormEvent, useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { CameraIcon, CloseIcon } from '#/shared/ui/icons.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { ArrowUpIcon } from '../icons.tsx'

export interface VideoReply {
  /** A recording that waits to be sent. */
  videoId: string | undefined
  onRecord: () => void
  onRemove: () => void
}

interface ReplyFormProps {
  /** The first name of the person who reads it. */
  client: string
  video: VideoReply
  onSend: (reply: { body: string; videoId: string | undefined }) => Promise<void>
}

export function ReplyForm({ client, video, onSend }: ReplyFormProps) {
  const [body, setBody] = useState('')
  const [isSending, setSending] = useState(false)
  const [hasFailed, setFailed] = useState(false)
  const { videoId, onRecord, onRemove } = video
  const isEmpty = !body.trim() && !videoId

  async function send() {
    if (isEmpty || isSending) return
    setSending(true)
    setFailed(false)
    try {
      await onSend({ body: body.trim(), videoId })
      setBody('')
      if (videoId) onRemove()
    } catch {
      setFailed(true)
    }
    setSending(false)
  }

  return (
    <div className="mt-auto flex flex-col gap-2">
      {hasFailed && (
        <Notice tone="error">
          <p>That didn’t send. {client} hasn’t seen it.</p>
          <Button tone="white" className="mt-3" onClick={() => void send()}>
            Try again
          </Button>
        </Notice>
      )}
      {videoId ? (
        <p className="flex h-14 items-center gap-2.5 rounded-full bg-white pr-1.5 pl-5 text-base">
          <CameraIcon className="text-cobalt" />
          <span className="flex-1">Your recording is ready</span>
          <Button tone="plain" size="icon" aria-label="Leave out the recording" onClick={onRemove}>
            <CloseIcon />
          </Button>
        </p>
      ) : (
        // A phone cannot record its screen, but it can film an answer.
        <Button tone="white" className="w-full" onClick={onRecord}>
          <CameraIcon />
          Record a reply
        </Button>
      )}
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          void send()
        }}
        className="focus-within:outline-cobalt flex items-end gap-1.5 rounded-[27px] bg-white p-[5px] pl-5 focus-within:outline-2"
      >
        <textarea
          aria-label={`Reply to ${client}`}
          placeholder={`Reply to ${client}`}
          rows={1}
          maxLength={5000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends, as in a chat. An input method uses Enter to pick a word.
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            void send()
          }}
          className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-[1.45] outline-none placeholder:text-[#6b7378]"
        />
        <Button type="submit" tone="cobalt" size="icon" aria-label="Send the reply" disabled={isEmpty || isSending}>
          <ArrowUpIcon />
        </Button>
      </form>
    </div>
  )
}
