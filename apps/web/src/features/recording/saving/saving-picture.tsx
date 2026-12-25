import type { ReactNode } from 'react'

import { RecordIcon } from '#/shared/ui/icons.tsx'

/** A frame of the recording, a little faded because it is not saved yet. */
export function SavingPicture({ url, badge }: { url: string | null; badge?: ReactNode }) {
  return (
    <div className="bg-sky relative aspect-video w-full overflow-hidden rounded-[28px]">
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <span className="text-cobalt flex size-full items-center justify-center">
          {!badge && <RecordIcon width={44} height={44} />}
        </span>
      )}
      <span className={`absolute inset-0 ${badge ? 'bg-white/60' : 'bg-white/35'}`} />
      {badge && (
        <span className="absolute top-1/2 left-1/2 flex size-[60px] -translate-1/2 items-center justify-center rounded-full bg-white shadow-[0_0_0_5px_rgb(255_255_255/.6),0_12px_28px_-8px_rgb(4_24_42/.45)]">
          {badge}
        </span>
      )}
    </div>
  )
}
