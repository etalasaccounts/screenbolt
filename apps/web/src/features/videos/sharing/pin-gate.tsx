import { useRouter } from '@tanstack/react-router'
import { type FormEvent, useRef, useState } from 'react'

import { ApiClientError, apiPost } from '#/shared/http/api-fetch.ts'
import { Button } from '#/shared/ui/button.tsx'
import { ClockIcon, PlayIcon } from '#/shared/ui/icons.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import { Digits } from './digits.tsx'

const LENGTH = 6

const messages = {
  wrong: 'That’s not it. Check the last few digits.',
  offline: 'We couldn’t check it. Your PIN is still filled in.',
}

/** Asks for the PIN. The server then sets a cookie and renders the page with the video. */
export function PinGate({ videoId }: { videoId: string }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [state, setState] = useState<'idle' | 'checking' | 'blocked' | keyof typeof messages>('idle')
  const isWrong = state === 'wrong'
  const message = state === 'wrong' || state === 'offline' ? messages[state] : null

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (state === 'checking' || value.length !== LENGTH) return
    setState('checking')
    try {
      await apiPost(`/api/videos/${videoId}/pin/verify`, { pin: value })
      await router.invalidate()
    } catch (error) {
      const status = error instanceof ApiClientError ? error.status : 0
      setState(status === 429 ? 'blocked' : status === 401 ? 'wrong' : 'offline')
      inputRef.current?.focus()
    }
  }

  if (state === 'blocked') {
    return (
      <div role="alert" className="flex flex-col items-center text-center">
        <span className="bg-fog flex size-[60px] items-center justify-center rounded-full">
          <ClockIcon width={26} height={26} />
        </span>
        <h1 className="serif-title mt-5 text-[44px]">
          Take <em>a break</em>
        </h1>
        <p className="text-ash mt-3 text-base leading-[1.45]">Too many tries. You can go again in 15 minutes.</p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="text-center">
      <h1 className="serif-title text-[44px] md:text-[50px]">
        Got <em>the PIN?</em>
      </h1>
      <p id="pin-help" className="text-ash mt-2.5 mb-6 text-base leading-[1.45]">
        It’s the six digits that came with your link.
      </p>
      {/* One field over the six boxes, so that pasting and a screen reader work as with any field. */}
      <div className="group relative">
        <Digits
          value={value}
          className={(index) =>
            `h-[60px] rounded-[18px] border-2 text-[26px] transition-colors md:h-[72px] md:text-[30px] ${
              isWrong
                ? 'border-danger-strong bg-blush'
                : `border-transparent bg-fog ${index === Math.min(value.length, LENGTH - 1) ? 'group-focus-within:border-cobalt group-focus-within:bg-white' : ''}`
            }`
          }
        />
        <input
          ref={inputRef}
          aria-label="PIN"
          aria-describedby="pin-help"
          aria-invalid={isWrong}
          inputMode="numeric"
          autoComplete="one-time-code"
          // biome-ignore lint/a11y/noAutofocus: The PIN is the only thing on this page.
          autoFocus
          value={value}
          readOnly={state === 'checking'}
          onChange={(event) => {
            setValue(event.target.value.replace(/\D/g, '').slice(0, LENGTH))
            setState('idle')
          }}
          className="absolute inset-0 size-full cursor-text opacity-0"
        />
      </div>
      {message && (
        <p role="alert" className="text-danger mt-3.5 text-base leading-[1.4]">
          {message}
        </p>
      )}
      {state === 'checking' ? (
        <p role="status" className="mt-4 flex h-14 items-center justify-center gap-3 text-base">
          <Spinner />
          Checking
        </p>
      ) : (
        <Button type="submit" tone="cobalt" size="xl" className="mt-4 w-full" disabled={value.length !== LENGTH}>
          {message ? (
            'Try again'
          ) : (
            <>
              <PlayIcon width={16} height={16} />
              Watch
            </>
          )}
        </Button>
      )}
    </form>
  )
}
