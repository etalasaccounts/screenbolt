import type { ReactNode } from 'react'

import { formatDuration } from '#/shared/format.ts'
import { Button } from '#/shared/ui/button.tsx'
import { PauseIcon, PlayIcon, TrashIcon } from '#/shared/ui/icons.tsx'
import { MicrophoneIcon, MicrophoneOffIcon, WebcamIcon } from '../icons.tsx'

interface ControlBarProps {
  elapsedMs: number
  isPaused: boolean
  /** Null when the recording has no microphone. */
  isMuted: boolean | null
  /** Null when there is no camera to hide. */
  isCameraHidden: boolean | null
  /** The camera fills the page, and the buttons stand at its edges. */
  isOverCamera: boolean
  /** Something the person must know now. */
  message: string | null
  onMute: () => void
  onHideCamera: () => void
  onPause: () => void
  onDiscard: () => void
  onStop: () => void
}

export function ControlBar(props: ControlBarProps) {
  const { elapsedMs, isPaused, isMuted, isCameraHidden, isOverCamera, message } = props
  const time = (
    <>
      <span
        aria-hidden="true"
        className={`size-3 flex-none ${isPaused ? 'rounded-[3px] bg-[#8b9298]' : 'rounded-full bg-[#ff3b30]'}`}
      />
      <span role="timer" aria-label="Recorded" className="tabular-nums">
        {formatDuration(elapsedMs / 1000)}
      </span>
    </>
  )
  const microphone = isMuted !== null && (
    <BarButton label={isMuted ? 'Unmute microphone' : 'Mute microphone'} isWarning={isMuted} onClick={props.onMute}>
      {isMuted ? <MicrophoneOffIcon /> : <MicrophoneIcon />}
    </BarButton>
  )
  const pause = (
    <BarButton label={isPaused ? 'Go on' : 'Pause'} onClick={props.onPause}>
      {isPaused ? <PlayIcon width={16} height={16} /> : <PauseIcon width={16} height={16} />}
    </BarButton>
  )
  const notice = message && (
    <p role="status" className="rounded-full bg-white px-5 py-3 text-center text-base leading-[1.35] shadow-lg">
      {message}
    </p>
  )

  if (isOverCamera) {
    return (
      <div className="text-ink pointer-events-none fixed inset-0 z-[60] mx-auto flex max-w-[640px] flex-col justify-between px-4 pt-[18px] pb-7 [&>*]:pointer-events-auto">
        <div className="flex items-center justify-between">
          <span className="flex h-11 items-center gap-2.5 rounded-full bg-white px-[18px] text-[17px]">{time}</span>
          <Button tone="white" size="icon" aria-label="Throw away" onClick={props.onDiscard}>
            <TrashIcon />
          </Button>
        </div>
        <div className="flex flex-col items-center gap-3">
          {notice}
          <div
            role="toolbar"
            aria-label="Recording controls"
            className="bg-ink flex w-full items-center justify-between rounded-full p-3 text-white"
          >
            <span className="flex size-14 items-center justify-center">{microphone}</span>
            <Button tone="cobalt" className="h-[60px] px-11 text-lg" onClick={props.onStop}>
              Stop
            </Button>
            <span className="flex size-14 items-center justify-center">{pause}</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="text-ink fixed inset-x-3 bottom-9 z-[60] mx-auto flex w-fit max-w-full flex-col items-center gap-3">
      {notice}
      <div
        role="toolbar"
        aria-label="Recording controls"
        className="bg-ink flex items-center gap-0.5 rounded-full p-2 pl-6 text-white shadow-[0_24px_50px_-14px_rgb(4_24_42/.6)]"
      >
        <span className="mr-4 flex items-center gap-3 text-xl leading-none">{time}</span>
        {microphone}
        {isCameraHidden !== null && (
          <BarButton
            label={isCameraHidden ? 'Show camera' : 'Hide camera'}
            isWarning={isCameraHidden}
            onClick={props.onHideCamera}
          >
            <WebcamIcon />
          </BarButton>
        )}
        {pause}
        <BarButton label="Throw away" onClick={props.onDiscard}>
          <TrashIcon />
        </BarButton>
        <Button tone="cobalt" className="ml-2 h-12 px-[26px] text-base" onClick={props.onStop}>
          Stop
        </Button>
      </div>
    </div>
  )
}

interface BarButtonProps {
  label: string
  isWarning?: boolean
  onClick: () => void
  children: ReactNode
}

function BarButton({ label, isWarning = false, onClick, children }: BarButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex size-11 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white ${isWarning ? 'bg-[#3a1f1d] text-[#ff8a80]' : ''}`}
    >
      {children}
    </button>
  )
}
