import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { formatDay } from '#/shared/format.ts'
import { buttonStyle } from '#/shared/ui/button.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { type PaidPlan, planOffers } from './plan-offers.ts'

const SHOWN_ON = 'plan-reminder-shown-on'
const WEEK = 7 * 24 * 60 * 60 * 1000

/** Whether to say that a plan ends: in its last week, and once a day. */
export function isReminderDue(endsAt: string, now: Date, shownOn: string | null): boolean {
  const left = new Date(endsAt).getTime() - now.getTime()
  return left > 0 && left <= WEEK && shownOn !== now.toDateString()
}

export function EndingSoon({ plan, endsAt }: { plan: PaidPlan; endsAt: string }) {
  const [isShown, setShown] = useState(false)

  useEffect(() => {
    const now = new Date()
    if (!isReminderDue(endsAt, now, localStorage.getItem(SHOWN_ON))) return
    localStorage.setItem(SHOWN_ON, now.toDateString())
    setShown(true)
  }, [endsAt])

  if (!isShown) return null

  return (
    <div className="mb-7">
      <Notice>
        {planOffers[plan].name} runs out on {formatDay(endsAt)}.
        <div className="mt-2.5">
          <Link to="/d/settings/billing" className={buttonStyle({ tone: 'white' })}>
            Add a month
          </Link>
        </div>
      </Notice>
    </div>
  )
}
