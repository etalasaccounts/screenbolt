import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'

import { CheckoutDialog } from './checkout/checkout-dialog.tsx'
import type { PaymentSettings } from './checkout/payment-window.ts'
import { useCheckout } from './checkout/use-checkout.ts'
import { PaidPlanView } from './paid-plan.tsx'
import { PlanList } from './plan-list.tsx'
import { planOffers } from './plan-offers.ts'
import { PurchaseDialog } from './purchase-dialog.tsx'
import { TeamPlanView } from './team-plan.tsx'

interface PlanPageProps {
  usage: {
    plan: 'free' | 'premium'
    paidBy: { ownerName: string | null; workspaceName: string } | null
    videoCount: number
    maxVideos: number | null
    endsAt: string | null
  }
  /** How many people the plan pays for, and how many there are. */
  team: { seats: number; people: number }
  isCancelled: boolean
  payment: PaymentSettings
  /** Asks what to buy at once, for a link that already chose Premium. */
  isBuying: boolean
}

export function PlanPage({ usage, team, isCancelled, payment, isBuying }: PlanPageProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const hasStarted = useRef(false)
  const [buying, setBuying] = useState<'start' | 'time' | 'people' | null>(null)

  /** The plan also decides what the sidebar and the library show. */
  const refresh = useCallback(async () => {
    await Promise.all([queryClient.invalidateQueries(), router.invalidate()])
  }, [queryClient, router])
  const { checkout, pay, verify, close } = useCheckout(payment, refresh)

  useEffect(() => {
    if (!isBuying || hasStarted.current || usage.plan !== 'free') return
    hasStarted.current = true
    setBuying('start')
  }, [isBuying, usage.plan])

  if (usage.paidBy) return <TeamPlanView {...usage.paidBy} />

  return (
    <>
      {usage.plan === 'free' ? (
        <PlanList used={usage.videoCount} total={usage.maxVideos ?? 0} onChoose={() => setBuying('start')} />
      ) : (
        <PaidPlanView
          endsAt={usage.endsAt}
          isCancelled={isCancelled}
          team={team}
          onAddTime={() => setBuying('time')}
          onAddPeople={() => setBuying('people')}
          onChange={refresh}
        />
      )}
      {buying && (
        <PurchaseDialog
          kind={buying}
          team={team}
          endsAt={usage.endsAt}
          onPay={(purchase) => {
            setBuying(null)
            void pay(purchase)
          }}
          onClose={() => setBuying(null)}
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
