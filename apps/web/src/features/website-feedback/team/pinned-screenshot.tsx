import type { ReactNode } from 'react'

import { NoPictureIcon } from './icons.tsx'

interface PinnedScreenshotProps {
  url: string | null
  pin: { x: number; y: number }
  alt: string
  /** The size of the client's window, which the picture has too. With it, a low box shows the part around the pin. */
  screen?: { width: number; height: number }
  className: string
  /** Shown instead of a picture that did not arrive. */
  children?: ReactNode
}

/** Cards in the board have this shape. */
const CARD_RATIO = 16 / 8.6

/** How much of the top of the picture to leave out, as a part of its height. */
export function cutAbove(pinY: number, screen: { width: number; height: number }): number {
  const visible = Math.min(1, screen.width / screen.height / CARD_RATIO)
  return Math.min(Math.max(pinY - visible / 2, 0), 1 - visible)
}

/** The screenshot of a comment, with the pin where the client clicked. */
export function PinnedScreenshot({ url, pin, alt, screen, className, children }: PinnedScreenshotProps) {
  if (!url) {
    return (
      <span className={`bg-fog text-ash flex flex-col items-center justify-center gap-2.5 text-base ${className}`}>
        <NoPictureIcon width={28} height={28} />
        {children}
      </span>
    )
  }
  return (
    <span className={`bg-sky relative block overflow-hidden ${className}`}>
      <span
        className="relative block"
        style={screen && { transform: `translateY(-${cutAbove(pin.y, screen) * 100}%)` }}
      >
        <img src={url} alt={alt} loading="lazy" decoding="async" className="block h-auto w-full" />
        <span
          aria-hidden="true"
          style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
          className="bg-leaf absolute size-7 -translate-y-full rounded-[50%_50%_50%_4px] shadow-[0_0_0_3px_#fff]"
        />
      </span>
    </span>
  )
}
