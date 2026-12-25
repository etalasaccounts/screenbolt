import { type ReactNode, type RefObject, useEffect, useState } from 'react'

import type { Box } from './edit.ts'

interface PreviewProps {
  ref: RefObject<HTMLVideoElement | null>
  blob: Blob
  picture: { width: number; height: number }
  crop: Box | null
  /** A click on the video. The button and the space bar do the same. */
  onPress: () => void
  /** Lies over the video. */
  children?: ReactNode
}

/** The video as it will be saved. */
export function Preview({ ref, blob, picture, crop, onPress, children }: PreviewProps) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const next = URL.createObjectURL(blob)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [blob])

  const box = crop ?? { x: 0, y: 0, ...picture }
  const percent = (value: number) => `${value * 100}%`

  return (
    <div className="flex min-w-0 flex-1 items-center justify-center p-3.5">
      <div
        className="relative"
        style={{
          aspectRatio: `${box.width} / ${box.height}`,
          // As large as the page allows. The rest of the page takes about 360 pixels of its height.
          width: `min(100%, 900px, calc(max(200px, 100dvh - 360px) * ${box.width / box.height}))`,
        }}
      >
        <div className="absolute inset-0 overflow-hidden rounded-[28px]">
          <video
            ref={ref}
            src={url}
            playsInline
            preload="auto"
            onClick={onPress}
            className="absolute max-w-none"
            style={{
              width: percent(picture.width / box.width),
              height: percent(picture.height / box.height),
              left: percent(-box.x / box.width),
              top: percent(-box.y / box.height),
            }}
          >
            <track kind="captions" />
          </video>
        </div>
        {children}
      </div>
    </div>
  )
}
