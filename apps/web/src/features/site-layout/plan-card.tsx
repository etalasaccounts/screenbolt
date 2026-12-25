import { Link } from '@tanstack/react-router'

import { formatDay } from '#/shared/format.ts'
import { UsageDots } from '#/shared/ui/usage-dots.tsx'

export interface PlanUsage {
  plan: 'free' | 'pro' | 'business'
  videoCount: number
  /** Null when the plan has no limit. */
  maxVideos: number | null
  /** When a paid plan ends. */
  endsAt: string | null
}

export function PlanCard({ usage, className }: { usage: PlanUsage; className: string }) {
  return (
    <Link to="/d/settings/billing" className={`block rounded-[22px] text-[15px] leading-[1.3] ${className}`}>
      {usage.maxVideos === null ? (
        <>
          On {usage.plan === 'business' ? 'Business' : 'Pro'}
          {usage.endsAt && <span className="text-ash mt-1 block text-sm">Until {formatDay(usage.endsAt)}</span>}
        </>
      ) : (
        <>
          {usage.videoCount} of {usage.maxVideos} free videos
          <UsageDots
            used={usage.videoCount}
            total={usage.maxVideos}
            className="mt-3.5 gap-2 [--dot:15px] max-md:[--dot:13px]"
          />
        </>
      )}
    </Link>
  )
}
