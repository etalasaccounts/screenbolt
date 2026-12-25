import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useRef } from 'react'

import { CheckoutDialog } from './checkout/checkout-dialog.tsx'
import type { PaymentSettings } from './checkout/payment-window.ts'
import { useCheckout } from './checkout/use-checkout.ts'
import { PaidPlanView } from './paid-plan.tsx'
import { PlanList } from './plan-list.tsx'
import { type PaidPlan, planOffers } from './plan-offers.ts'

interface PlanPageProps {
  usage: { plan: 'free' | PaidPlan; videoCount: number; maxVideos: number | null; endsAt: string | null }
  isCancelled: boolean
  payment: PaymentSettings
  /** Opens the payment of this plan at once, for a link that already names it. */
  startWith: PaidPlan | null
}

export function PlanPage({ usage, isCancelled, payment, startWith }: PlanPageProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const hasStarted = useRef(false)

  /** The plan also decides what the sidebar and the library show. */
  const refresh = useCallback(async () => {
    await Promise.all([queryClient.invalidateQueries(), router.invalidate()])
  }, [queryClient, router])
  const { checkout, pay, verify, close } = useCheckout(payment, refresh)

  useEffect(() => {
    if (!startWith || hasStarted.current || usage.plan !== 'free') return
    hasStarted.current = true
    void pay(startWith)
  }, [startWith, usage.plan, pay])

  function choose(plan: PaidPlan) {
    void pay(plan)
  }

  return (
    <>
      {usage.plan === 'free' ? (
        <PlanList used={usage.videoCount} total={usage.maxVideos ?? 0} onChoose={choose} />
      ) : (
        <PaidPlanView
          plan={usage.plan}
          endsAt={usage.endsAt}
          isCancelled={isCancelled}
          onChoose={choose}
          onChange={refresh}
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
