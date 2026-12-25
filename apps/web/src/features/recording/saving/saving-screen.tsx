import { type FormEvent, type ReactNode, useState } from 'react'

import { formatDuration } from '#/shared/format.ts'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { WarningIcon } from '#/shared/ui/icons.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import { useOnline } from '#/shared/ui/use-online.ts'
import { DownloadIcon, LoginLockIcon, NoInternetIcon, RoomIcon } from '../icons.tsx'
import type { RecordingUsage, Take } from '../recording-request.ts'
import { SavingPicture } from './saving-picture.tsx'
import { secondsOver } from './saving-state.ts'
import { useSaving } from './use-saving.ts'

interface SavingScreenProps {
  take: Take
  usage: RecordingUsage | null
  loadUsage: () => Promise<RecordingUsage>
  onSaved: (videoId: string) => Promise<void>
  /** Null on a phone, which has no editor. */
  onCut: (() => void) | null
}

/** Fills the page until the video is safe on the server. */
export function SavingScreen({ take, usage: firstUsage, loadUsage, onSaved, onCut }: SavingScreenProps) {
  const { saving, previewUrl, usage, retry, rename } = useSaving({ take, usage: firstUsage, loadUsage, onSaved })
  const isOnline = useOnline()

  const page = (content: {
    badge?: ReactNode
    percent?: number
    title: ReactNode
    text: string
    children?: ReactNode
  }) => (
    <main className="text-ink fixed inset-0 z-[80] overflow-y-auto bg-white">
      <div className="mx-auto flex min-h-full w-full max-w-[560px] flex-col items-center justify-center px-5 py-10 text-center">
        <SavingPicture url={previewUrl} badge={content.badge} />
        {content.percent !== undefined && (
          <div
            role="progressbar"
            aria-label="Uploaded"
            aria-valuenow={content.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="bg-sky mt-[30px] h-2.5 w-full max-w-[420px] overflow-hidden rounded-full"
          >
            <span
              className="bg-cobalt block h-full rounded-full transition-[width]"
              style={{ width: `${content.percent}%` }}
            />
          </div>
        )}
        <h1 className="serif-title mt-[26px] text-[44px] md:text-[56px]">{content.title}</h1>
        <p role="status" className="text-ash mt-3 mb-[30px] max-w-[42ch] text-lg leading-[1.45]">
          {content.text}
        </p>
        {content.children}
      </div>
    </main>
  )

  const download = (
    <Button size="lg" onClick={() => saveToComputer(take)}>
      <DownloadIcon />
      Save to this computer
    </Button>
  )
  const goPro = (tone: 'cobalt' | 'fog') => (
    <a href="/d/settings/billing" target="_blank" rel="noopener" className={buttonStyle({ tone, size: 'lg' })}>
      Go Pro
    </a>
  )

  if (saving.name === 'finishing') {
    return page({
      badge: <Spinner className="border-t-cobalt size-[30px] border-[3px] border-[#d5dde2]" />,
      title: (
        <>
          Almost <em>ready</em>
        </>
      ),
      text: 'Putting the pieces together. Your link comes next.',
    })
  }

  if (saving.name === 'uploading') {
    const { percent, left } = saving
    if (!isOnline) {
      return page({
        badge: <NoInternetIcon width={28} height={28} />,
        title: (
          <>
            Waiting <em>for internet</em>
          </>
        ),
        text: `${percent}% is up. The rest goes by itself when you’re back online.`,
        children: download,
      })
    }
    return page({
      percent,
      title: (
        <>
          Saving <em>your video</em>
        </>
      ),
      text: `${percent}%. Keep this tab open${left ? `, ${left} left` : ''}.`,
      children: <NameField name={take.title ?? ''} onRename={rename} />,
    })
  }

  if (saving.problem === 'logged-out') {
    return page({
      badge: <LoginLockIcon width={28} height={28} />,
      title: (
        <>
          Log in <em>to save it</em>
        </>
      ),
      text: 'You were logged out while recording. It waits right here.',
      children: (
        <a href="/login" target="_blank" rel="noopener" className={buttonStyle({ tone: 'cobalt', size: 'lg' })}>
          Log in
        </a>
      ),
    })
  }

  if (saving.problem === 'no-room') {
    return page({
      badge: <RoomIcon width={28} height={28} />,
      title: (
        <>
          No room <em>for this one</em>
        </>
      ),
      text: `All ${usage?.maxVideos ?? ''} free videos are used. Delete one and this saves by itself.`,
      children: (
        <div className="flex flex-wrap justify-center gap-2">
          <a href="/d" target="_blank" rel="noopener" className={buttonStyle({ tone: 'cobalt', size: 'lg' })}>
            Choose one to delete
          </a>
          {goPro('fog')}
        </div>
      ),
    })
  }

  if (saving.problem === 'too-long') {
    return page({
      badge: <span className="text-[15px] tabular-nums">{formatDuration(take.seconds)}</span>,
      title: (
        <>
          A bit <em>too long</em>
        </>
      ),
      text: `${usage?.planName} videos go up to ${(usage?.maxSeconds ?? 0) / 60} minutes. Cut ${formatDuration(secondsOver(take.seconds, usage))}, or get a bigger plan and keep it all.`,
      children: (
        <div className="flex flex-wrap justify-center gap-2">
          {onCut && (
            <Button tone="cobalt" size="lg" onClick={onCut}>
              Cut it down
            </Button>
          )}
          {goPro(onCut ? 'fog' : 'cobalt')}
          {!onCut && download}
        </div>
      ),
    })
  }

  return page({
    badge: <WarningIcon width={28} height={28} className="text-danger" />,
    title: (
      <>
        That didn’t <em>save</em>
      </>
    ),
    text: 'Your recording is still here. Don’t close this tab.',
    children: (
      <div className="flex flex-wrap justify-center gap-2">
        <Button tone="cobalt" size="lg" onClick={retry}>
          Try again
        </Button>
        {download}
      </div>
    ),
  })
}

function saveToComputer({ blob, title }: Take) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${title || 'Screenbolt recording'}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`
  link.click()
  // The browser needs a moment to read it.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Names the video while it uploads. */
function NameField({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [value, setValue] = useState(name)
  const [saved, setSaved] = useState(name)

  function submit(event: FormEvent) {
    event.preventDefault()
    onRename(value)
    setSaved(value)
  }

  return (
    <form
      onSubmit={submit}
      className="bg-fog has-[input:focus-visible]:outline-cobalt flex w-full max-w-[460px] gap-1.5 rounded-full p-1.5 pl-[22px] has-[input:focus-visible]:outline-2"
    >
      <input
        aria-label="Name this video"
        placeholder="Name this video"
        maxLength={200}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="h-12 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-[#6b7378]"
      />
      <Button type="submit" tone="white" className="h-12" disabled={value.trim() === '' || value === saved}>
        {value === saved && saved !== name ? 'Named' : 'Rename'}
      </Button>
    </form>
  )
}
