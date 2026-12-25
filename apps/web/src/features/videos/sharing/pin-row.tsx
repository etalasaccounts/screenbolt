import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { apiPut } from '#/shared/http/api-fetch.ts'
import { Button } from '#/shared/ui/button.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import { Switch } from '#/shared/ui/switch.tsx'
import { LockIcon } from '../icons.tsx'
import { CopyButton } from './copy-button.tsx'
import { Digits } from './digits.tsx'
import { watchUrl } from './share-links.ts'
import { ShareRow } from './share-row.tsx'

interface PinRowProps {
  videoId: string
  pin: string | null
  onChange: (pin: string | null) => void
  onCopied: () => void
  onBlocked: () => void
}

/** Turns the PIN on and off, and replaces it. */
export function PinRow({ videoId, pin, onChange, onCopied, onBlocked }: PinRowProps) {
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'saving' | 'replacing'>('idle')
  /** What the person wanted, to try it again. */
  const [failed, setFailed] = useState<boolean | null>(null)

  /** Turning it on while it is on makes a new PIN. */
  async function save(enabled: boolean) {
    setState('saving')
    setFailed(null)
    try {
      const saved = await apiPut<{ pin: string | null }>(`/api/videos/${videoId}/pin`, { enabled })
      onChange(saved.pin)
      void router.invalidate()
    } catch {
      setFailed(enabled)
    } finally {
      setState('idle')
    }
  }

  if (state === 'replacing' && pin) {
    return (
      <div className="bg-fog rounded-[24px] p-5">
        <h3 className="serif-title text-[30px]">
          Make a <em>new PIN?</em>
        </h3>
        <p className="text-ash mt-2 mb-4 text-base leading-[1.45]">
          {pin} stops working. Anyone you gave it to needs the new one.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button tone="white" onClick={() => setState('idle')}>
            Keep it
          </Button>
          <Button tone="ink" onClick={() => void save(true)}>
            New PIN
          </Button>
        </div>
      </div>
    )
  }

  const text = pin ? 'They need the link and the PIN.' : 'Off. Anyone with the link can watch.'
  return (
    <>
      <ShareRow
        icon={<LockIcon />}
        title="Ask for a PIN"
        text={state === 'saving' && !pin ? 'Making a PIN' : text}
        action={
          state === 'saving' ? (
            <Spinner className="border-t-cobalt mx-3 size-6 border-[3px] border-[#d5dde2]" />
          ) : (
            <Switch label="Ask for a PIN" isOn={pin !== null} onChange={(isOn) => void save(isOn)} />
          )
        }
      >
        {pin && (
          <div className="mt-3.5">
            <p className="sr-only">PIN: {pin}</p>
            <Digits value={pin} className={() => 'h-[54px] rounded-[16px] bg-white text-2xl md:h-[58px]'} />
            <div className="mt-2.5 flex flex-wrap gap-2">
              <CopyButton
                tone="white"
                className="flex-1"
                getText={() => `${watchUrl(videoId)}\nPIN: ${pin}`}
                onCopied={onCopied}
                onBlocked={onBlocked}
              >
                Copy link and PIN
              </CopyButton>
              <Button tone="white" className="flex-1" onClick={() => setState('replacing')}>
                New PIN
              </Button>
            </div>
          </div>
        )}
      </ShareRow>
      {failed !== null && (
        <Notice tone="error">
          {failNotice(failed, pin !== null)}
          <Button tone="white" className="mt-2.5 flex" onClick={() => void save(failed)}>
            Try again
          </Button>
        </Notice>
      )}
    </>
  )
}

function failNotice(enabled: boolean, hasPin: boolean): string {
  if (!enabled) return 'We couldn’t turn the PIN off. It still works.'
  if (hasPin) return 'We couldn’t make a new PIN. The old one still works.'
  return 'We couldn’t turn the PIN on. The video is still open to anyone with the link.'
}
