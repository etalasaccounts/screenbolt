import { useCallback, useState } from 'react'

import { apiPost } from '#/shared/http/api-fetch.ts'
import type { Purchase } from '../purchase.ts'
import { loadPaymentWindow, type PaymentSettings } from './payment-window.ts'

export interface Checkout {
  purchase: Purchase
  orderId: string | null
  /** `paying` is while the payment window is open. */
  status: 'opening' | 'paying' | 'closed' | 'failed' | 'confirming' | 'paid'
}

/** One payment, from the button to the answer of the bank. `onPaid` runs when the plan is on. */
export function useCheckout({ clientKey, isProduction }: PaymentSettings, onPaid: () => Promise<void>) {
  const [checkout, setCheckout] = useState<Checkout | null>(null)

  const verify = useCallback(
    async (purchase: Purchase, orderId: string) => {
      try {
        const { activated } = await apiPost<{ activated: boolean }>('/api/billing/verify', { orderId })
        if (activated) await onPaid()
        setCheckout({ purchase, orderId, status: activated ? 'paid' : 'confirming' })
      } catch {
        // The bank may have the money, so never say that it failed.
        setCheckout({ purchase, orderId, status: 'confirming' })
      }
    },
    [onPaid],
  )

  const pay = useCallback(
    async (purchase: Purchase) => {
      setCheckout({ purchase, orderId: null, status: 'opening' })
      try {
        const [open, { snapToken, orderId }] = await Promise.all([
          loadPaymentWindow({ clientKey, isProduction }),
          apiPost<{ snapToken: string; orderId: string }>('/api/billing/checkout', purchase),
        ])
        setCheckout({ purchase, orderId, status: 'paying' })
        const outcome = await open(snapToken)
        if (outcome === 'finished') await verify(purchase, orderId)
        else setCheckout({ purchase, orderId, status: outcome })
      } catch {
        setCheckout({ purchase, orderId: null, status: 'failed' })
      }
    },
    [clientKey, isProduction, verify],
  )

  return { checkout, pay, verify, close: () => setCheckout(null) }
}
