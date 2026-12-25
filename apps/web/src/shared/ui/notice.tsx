import type { ReactNode } from 'react'

import { InfoIcon, WarningIcon } from './icons.tsx'

/** A colored box with something the person must know. `error` is for what went wrong. */
export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error'; children: ReactNode }) {
  const isError = tone === 'error'
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex gap-[11px] rounded-[20px] px-4 py-3.5 text-[15px] leading-[1.4] ${isError ? 'bg-blush' : 'bg-sky'}`}
    >
      {isError ? (
        <WarningIcon width={20} height={20} className="text-danger flex-none" />
      ) : (
        <InfoIcon width={20} height={20} className="text-cobalt flex-none" />
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
