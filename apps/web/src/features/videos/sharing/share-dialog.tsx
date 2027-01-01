import { useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { apiPut } from '#/shared/http/api-fetch.ts'
import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button } from '#/shared/ui/button.tsx'
import { CloseIcon, SearchIcon } from '#/shared/ui/icons.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { Switch } from '#/shared/ui/switch.tsx'
import { waitForExit } from '#/shared/ui/wait-for-exit.ts'
import { CodeIcon } from '../icons.tsx'
import { CopyButton } from './copy-button.tsx'
import { PinRow } from './pin-row.tsx'
import { embedCode, watchUrl } from './share-links.ts'
import { ShareRow } from './share-row.tsx'

export interface SharedVideo {
  id: string
  isPublic: boolean
  pinEnabled: boolean
  /** Only the owner gets to see it. */
  pin: string | null
  owner: { name: string; image: string | null }
}

interface ShareDialogProps {
  video: SharedVideo
  isOwner: boolean
  onClose: () => void
}

/** Open for as long as it is on the page. */
export function ShareDialog({ video, isOwner, onClose }: ShareDialogProps) {
  const router = useRouter()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const linkRef = useRef<HTMLInputElement>(null)
  const [pin, setPin] = useState(video.pin)
  const [isPublic, setPublic] = useState(video.isPublic)
  const [problem, setProblem] = useState<'copy' | 'search' | null>(null)
  const hasPin = isOwner ? pin !== null : video.pinEnabled

  // The browser then keeps the focus inside, closes it with Escape and gives the focus back.
  useEffect(() => dialogRef.current?.showModal(), [])

  function trackShare() {
    setProblem(null)
    window.umami?.track('video-shared', { has_pin: hasPin })
  }

  function selectLink() {
    setProblem('copy')
    linkRef.current?.select()
  }

  async function changeSearch(next: boolean) {
    setPublic(next)
    setProblem(null)
    try {
      await apiPut(`/api/videos/${video.id}`, { isPublic: next })
      void router.invalidate()
    } catch {
      setPublic(!next)
      setProblem('search')
    }
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: A click outside closes it. The keyboard has Escape.
    <dialog
      ref={dialogRef}
      aria-labelledby="share-title"
      onClose={(event) => void waitForExit(event.currentTarget).then(onClose)}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close()
      }}
      className="sheet text-ink m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[32px] bg-white outline-none backdrop:bg-black/35 md:m-auto md:w-[520px] md:rounded-[32px] md:shadow-[0_40px_80px_-30px_rgb(4_24_42/.45)] md:backdrop:bg-[rgb(236_243_248/.72)] md:backdrop:backdrop-blur-md"
    >
      <div className="flex flex-col gap-2.5 px-4 pt-3 pb-6 md:p-7">
        <span aria-hidden="true" className="bg-mist mx-auto mb-1 h-[5px] w-11 rounded-full md:hidden" />
        <div className="mb-1.5 flex items-center justify-between">
          <h2 id="share-title" className="serif-title text-[38px]">
            Share <em>it</em>
          </h2>
          <Button size="icon" aria-label="Close" onClick={() => dialogRef.current?.close()}>
            <CloseIcon />
          </Button>
        </div>

        <div className="field bg-fog flex items-center gap-2 rounded-full p-1 pl-[18px]">
          <input
            ref={linkRef}
            readOnly
            aria-label="Link to the video"
            value={watchUrl(video.id)}
            onFocus={(event) => event.target.select()}
            className="min-w-0 flex-1 truncate bg-transparent text-base outline-none"
          />
          <CopyButton tone="cobalt" getText={() => watchUrl(video.id)} onCopied={trackShare} onBlocked={selectLink}>
            Copy link
          </CopyButton>
        </div>
        {problem === 'copy' && (
          <Notice>Your browser won’t let us copy. The link is selected, so press ⌘C or Ctrl+C.</Notice>
        )}

        {isOwner ? (
          <>
            <PinRow videoId={video.id} pin={pin} onChange={setPin} onCopied={trackShare} onBlocked={selectLink} />
            <ShareRow
              icon={<SearchIcon />}
              title="Show in search engines"
              text={hasPin ? 'Off while a PIN is on.' : 'Your link works either way.'}
              action={
                !hasPin && (
                  <Switch label="Show in search engines" isOn={isPublic} onChange={(next) => void changeSearch(next)} />
                )
              }
            />
            {problem === 'search' && <Notice tone="error">That didn’t save. Please try again.</Notice>}
          </>
        ) : (
          <p className="text-ash flex items-center gap-2.5 px-2 py-1.5 text-[15px] leading-[1.4]">
            <Avatar name={video.owner.name} image={video.owner.image} className="size-8 text-xs" />
            Only {video.owner.name.split(' ')[0]} can change the PIN on this one.
          </p>
        )}

        <ShareRow
          icon={<CodeIcon />}
          title="Embed on your site"
          text={hasPin ? 'Off while a PIN is on.' : 'Paste the player into any page.'}
          action={
            !hasPin && (
              <CopyButton tone="white" getText={() => embedCode(video.id)} onBlocked={selectLink}>
                Copy code
              </CopyButton>
            )
          }
        />
      </div>
    </dialog>
  )
}
