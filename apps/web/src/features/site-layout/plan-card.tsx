import { Link } from '@tanstack/react-router'

import { formatDay } from '#/shared/format.ts'
import { UsageDots } from '#/shared/ui/usage-dots.tsx'

export interface PlanUsage {
  plan: 'free' | 'premium'
  videoCount: number
  /** Null when the plan has no limit. */
  maxVideos: number | null
  /** When a paid plan ends. */
  endsAt: string | null
}

export function PlanCard({ usage, className }: { usage: PlanUsage; className: string }) {
  return (
    <Link
      to="/d/settings/billing"
      className={`pressable block rounded-[22px] text-[15px] leading-[1.3] [--press:.98] hover:shadow-[0_14px_30px_-18px_rgba(4,24,42,.4)] ${className}`}
    >
      {usage.maxVideos === null ? (
        <>
          On Premium
          {usage.endsAt && <span className="text-ash mt-1 block text-sm">Until {formatDay(usage.endsAt)}</span>}
        </>
      ) : (
        <>
          {usage.videoCount} of {usage.maxVideos} free videos
          <UsageDots used={usage.videoCount} total={usage.maxVideos} className="mt-3.5 gap-1.5 [--dot:11px]" />
        </>
      )}
    </Link>
  )
}
