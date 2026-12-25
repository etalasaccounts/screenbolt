import { useCallback, useState } from 'react'

import { apiPost } from '#/shared/http/api-fetch.ts'
import type { PaidPlan } from '../plan-offers.ts'
import { loadPaymentWindow, type PaymentSettings } from './payment-window.ts'

export interface Checkout {
  plan: PaidPlan
  orderId: string | null
  /** `paying` is while the payment window is open. */
  status: 'opening' | 'paying' | 'closed' | 'failed' | 'confirming' | 'paid'
}

/** One payment, from the button to the answer of the bank. `onPaid` runs when the plan is on. */
export function useCheckout({ clientKey, isProduction }: PaymentSettings, onPaid: () => Promise<void>) {
  const [checkout, setCheckout] = useState<Checkout | null>(null)

  const verify = useCallback(
    async (plan: PaidPlan, orderId: string) => {
      try {
        const { activated } = await apiPost<{ activated: boolean }>('/api/billing/verify', { orderId })
        if (activated) await onPaid()
        setCheckout({ plan, orderId, status: activated ? 'paid' : 'confirming' })
      } catch {
        // The bank may have the money, so never say that it failed.
        setCheckout({ plan, orderId, status: 'confirming' })
      }
    },
    [onPaid],
  )

  const pay = useCallback(
    async (plan: PaidPlan) => {
      setCheckout({ plan, orderId: null, status: 'opening' })
      try {
        const [open, { snapToken, orderId }] = await Promise.all([
          loadPaymentWindow({ clientKey, isProduction }),
          apiPost<{ snapToken: string; orderId: string }>('/api/billing/checkout', { plan }),
        ])
        setCheckout({ plan, orderId, status: 'paying' })
        const outcome = await open(snapToken)
        if (outcome === 'finished') await verify(plan, orderId)
        else setCheckout({ plan, orderId, status: outcome })
      } catch {
        setCheckout({ plan, orderId: null, status: 'failed' })
      }
    },
    [clientKey, isProduction, verify],
  )

  return { checkout, pay, verify, close: () => setCheckout(null) }
}
