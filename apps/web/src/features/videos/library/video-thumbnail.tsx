import type { ReactNode } from 'react'

import { formatDuration } from '#/shared/format.ts'
import { RecordIcon } from '#/shared/ui/icons.tsx'

/** `children` are drawn on top of the picture. */
export function VideoThumbnail({
  url,
  duration,
  children,
}: {
  url: string | null
  duration?: number | null
  children?: ReactNode
}) {
  return (
    <span className="bg-sky relative block aspect-[16/9.6] overflow-hidden rounded-3xl">
      {url ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
        />
      ) : (
        <span className="text-cobalt flex size-full items-center justify-center">
          <RecordIcon width={40} height={40} />
        </span>
      )}
      {duration ? (
        <span className="absolute top-3 right-3 rounded-full bg-white/90 px-[11px] py-[5px] text-[13px] leading-[1.2] tabular-nums">
          {formatDuration(duration)}
        </span>
      ) : null}
      {children}
    </span>
  )
}
