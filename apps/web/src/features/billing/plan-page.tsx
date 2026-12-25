import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'

import { CheckoutDialog } from './checkout/checkout-dialog.tsx'
import type { PaymentSettings } from './checkout/payment-window.ts'
import { useCheckout } from './checkout/use-checkout.ts'
import { PaidPlanView } from './paid-plan.tsx'
import { PlanList } from './plan-list.tsx'
import { type PaidPlan, planOffers } from './plan-offers.ts'
import { SeatsDialog } from './seats-dialog.tsx'
import { TeamPlanView } from './team-plan.tsx'

interface PlanPageProps {
  usage: {
    plan: 'free' | PaidPlan
    paidBy: { ownerName: string | null; workspaceName: string } | null
    videoCount: number
    maxVideos: number | null
    endsAt: string | null
  }
  /** How many people the plan pays for, and how many there are. */
  team: { seats: number; people: number }
  isCancelled: boolean
  payment: PaymentSettings
  /** Opens the payment of this plan at once, for a link that already names it. */
  startWith: PaidPlan | null
}

export function PlanPage({ usage, team, isCancelled, payment, startWith }: PlanPageProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const hasStarted = useRef(false)
  const [isCounting, setCounting] = useState<'start' | 'add' | null>(null)

  /** The plan also decides what the sidebar and the library show. */
  const refresh = useCallback(async () => {
    await Promise.all([queryClient.invalidateQueries(), router.invalidate()])
  }, [queryClient, router])
  const { checkout, pay, verify, close } = useCheckout(payment, refresh)

  useEffect(() => {
    if (!startWith || hasStarted.current || usage.plan !== 'free') return
    hasStarted.current = true
    if (startWith === 'business') setCounting('start')
    else void pay({ plan: startWith, seats: 1, isAdding: false })
  }, [startWith, usage.plan, pay])

  function choose(plan: PaidPlan) {
    // Another month of Business is for the same people.
    if (plan === 'business' && usage.plan !== 'business') setCounting('start')
    else void pay({ plan, seats: 1, isAdding: false })
  }

  if (usage.paidBy) return <TeamPlanView {...usage.paidBy} />

  return (
    <>
      {usage.plan === 'free' ? (
        <PlanList used={usage.videoCount} total={usage.maxVideos ?? 0} onChoose={choose} />
      ) : (
        <PaidPlanView
          plan={usage.plan}
          endsAt={usage.endsAt}
          isCancelled={isCancelled}
          team={team}
          onChoose={choose}
          onAddPeople={() => setCounting('add')}
          onChange={refresh}
        />
      )}
      {isCounting && (
        <SeatsDialog
          people={team.people}
          isAdding={isCounting === 'add'}
          endsAt={usage.endsAt}
          onPay={(seats) => {
            setCounting(null)
            void pay({ plan: 'business', seats, isAdding: isCounting === 'add' })
          }}
          onClose={() => setCounting(null)}
        />
      )}
      <CheckoutDialog
        checkout={checkout}
        currentPlan={planOffers[usage.plan].name}
        onPay={pay}
        onVerify={verify}
        onClose={close}
      />
    </>
  )
}
