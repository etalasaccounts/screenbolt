import { type FormEvent, type KeyboardEvent, type Ref, useEffect, useState } from 'react'

import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import { SendIcon } from '../../icons.tsx'

/** Must match the limit of POST /api/videos/$id/comments. */
const MAX_LENGTH = 2000

interface CommentFormProps {
  label: string
  /** Keeps what was written when the visitor leaves the page to log in. */
  draftKey: string
  isAuthenticated: boolean
  inputRef?: Ref<HTMLTextAreaElement>
  /** On the gray of the comments, or on the white of one comment. */
  tone: 'white' | 'fog'
  isOpen?: boolean
  onCancel?: () => void
  onPost: (content: string) => Promise<void>
}

export function CommentForm({
  label,
  draftKey,
  isAuthenticated,
  inputRef,
  tone,
  isOpen = false,
  onCancel,
  onPost,
}: CommentFormProps) {
  const [content, setContent] = useState('')
  const [state, setState] = useState<'idle' | 'posting' | 'failed' | 'needs-account'>('idle')
  const isPosting = state === 'posting'
  const excess = content.trim().length - MAX_LENGTH

  // After the first render, because the server does not know the draft.
  useEffect(() => {
    const draft = sessionStorage.getItem(draftKey)
    if (draft) setContent(draft)
  }, [draftKey])

  function change(text: string) {
    setContent(text)
    if (text) sessionStorage.setItem(draftKey, text)
    else sessionStorage.removeItem(draftKey)
  }

  async function post() {
    if (!content.trim() || excess > 0 || isPosting) return
    if (!isAuthenticated) {
      setState('needs-account')
      return
    }
    setState('posting')
    try {
      await onPost(content.trim())
      change('')
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void post()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void post()
  }

  function cancel() {
    change('')
    setState('idle')
    onCancel?.()
  }

  const isWriting = content !== ''
  const color = tone === 'white' ? 'bg-white' : 'bg-fog'

  return (
    <form onSubmit={submit}>
      {/* A pill to begin with, and a box with its buttons below once there are words in it. */}
      <div
        className={`has-focus-visible:outline-cobalt flex p-[5px] pl-5 has-focus-visible:outline-2 ${color} ${isWriting ? 'rounded-[20px]' : 'rounded-full'}`}
      >
        <textarea
          ref={inputRef}
          aria-label={label}
          placeholder={label}
          // biome-ignore lint/a11y/noAutofocus: The field appears because the person asked for it.
          autoFocus={isOpen}
          rows={1}
          value={content}
          readOnly={isPosting}
          onChange={(event) => change(event.target.value)}
          onKeyDown={onKeyDown}
          className={`field-sizing-content max-h-60 min-w-0 flex-1 resize-none bg-transparent py-[11px] text-base leading-[1.375] outline-none placeholder:text-[#6b7378] read-only:text-[#6b7378] ${isWriting ? 'min-h-[88px] pr-3.5' : 'min-h-[44px]'}`}
        />
        {!isWriting && (
          <span
            aria-hidden="true"
            className="bg-cobalt flex size-[42px] flex-none items-center justify-center self-center rounded-full text-white"
          >
            <SendIcon />
          </span>
        )}
      </div>
      {excess > 0 && (
        <p role="alert" className="text-danger mx-1.5 mt-2.5 text-[15px]">
          {excess} {excess === 1 ? 'letter' : 'letters'} over. {MAX_LENGTH.toLocaleString('en-US')} is the most.
        </p>
      )}
      {(isWriting || onCancel) && (
        <div className="mt-2 flex min-h-11 items-center justify-end gap-1.5">
          {isPosting ? (
            <span role="status" className="flex items-center gap-2.5 px-3 text-[15px]">
              <Spinner />
              Posting
            </span>
          ) : (
            <>
              <Button tone="plain" onClick={cancel}>
                Cancel
              </Button>
              {isWriting && (
                <Button type="submit" tone="cobalt" disabled={!content.trim() || excess > 0}>
                  Post
                </Button>
              )}
            </>
          )}
        </div>
      )}
      {state === 'failed' && (
        <div className="mt-2.5">
          <Notice tone="error">
            That didn’t go through. Your words are still here.
            <Button type="submit" tone="white" className="mt-2.5 flex">
              Try again
            </Button>
          </Notice>
        </div>
      )}
      {state === 'needs-account' && (
        <div className="mt-2.5">
          <Notice>
            Log in to post this. We’ll keep what you wrote.
            <AccountLinks />
          </Notice>
        </div>
      )}
    </form>
  )
}

function AccountLinks() {
  // Only shown after a click, so this never runs on the server.
  const search = new URLSearchParams({ callbackUrl: window.location.pathname })
  return (
    <span className="mt-2.5 flex flex-wrap gap-1.5">
      <a href={`/login?${search}`} className={buttonStyle({ tone: 'white' })}>
        Log in
      </a>
      <a href={`/signup?${search}`} className={buttonStyle({ tone: 'white' })}>
        Create an account
      </a>
    </span>
  )
}
