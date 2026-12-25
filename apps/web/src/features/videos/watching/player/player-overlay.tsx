import type { ReactNode } from 'react'

import { Button } from '#/shared/ui/button'
import { WarningIcon } from '#/shared/ui/icons'
import { Spinner } from '#/shared/ui/spinner'

/** Something in the middle of the video, with the words below it. */
export function PlayerOverlay({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="text-ink absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-white/30 px-4 text-center"
    >
      {children}
    </div>
  )
}

export function OverlayCircle({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-[60px] items-center justify-center rounded-full bg-white shadow-[0_0_0_5px_rgb(255_255_255/.6),0_12px_28px_-8px_rgb(4_24_42/.45)]">
      {children}
    </span>
  )
}

export function OverlayText({ children }: { children: ReactNode }) {
  return <span className="rounded-[20px] bg-white px-[18px] py-[9px] text-base leading-[1.35]">{children}</span>
}

/** Waiting, with the reason when there is one. */
export function WaitingOverlay({ text }: { text?: string }) {
  return (
    <PlayerOverlay>
      <OverlayCircle>
        <Spinner className="border-t-cobalt size-8 border-4 border-[#d5dde2]" />
      </OverlayCircle>
      {text ? <OverlayText>{text}</OverlayText> : <span className="sr-only">Loading</span>}
    </PlayerOverlay>
  )
}

export function FailedOverlay({ onRetry }: { onRetry: () => void }) {
  return (
    <PlayerOverlay>
      <OverlayCircle>
        <WarningIcon width={28} height={28} className="text-danger" />
      </OverlayCircle>
      <OverlayText>
        This video won’t play. <span className="text-ash">Check your internet, or try another browser.</span>
      </OverlayText>
      <Button tone="cobalt" onClick={onRetry}>
        Try again
      </Button>
    </PlayerOverlay>
  )
}
