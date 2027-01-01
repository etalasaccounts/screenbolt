import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { Link } from '@tanstack/react-router'

import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { DialogPanel, DialogText, DialogTitle } from '#/shared/ui/dialog-panel.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import { planOffers } from '../plan-offers.ts'
import type { Checkout } from './use-checkout.ts'

interface CheckoutDialogProps {
  checkout: Checkout | null
  /** The name of the plan that stays when nothing is paid. */
  currentPlan: string
  onPay: (purchase: Checkout['purchase']) => Promise<void>
  onVerify: (purchase: Checkout['purchase'], orderId: string) => Promise<void>
  onClose: () => void
}

/** Says how the payment goes. It steps aside while the payment window is open. */
export function CheckoutDialog({ checkout, currentPlan, onPay, onVerify, onClose }: CheckoutDialogProps) {
  if (!checkout || checkout.status === 'paying') return null
  const { purchase, orderId, status } = checkout
  const { name, art } = planOffers.premium

  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && status !== 'opening' && onClose()}>
      <DialogPanel isNext>
        {status === 'opening' && (
          <div className="flex flex-col items-center py-5 text-center">
            <Spinner className="border-t-cobalt mb-[18px] size-10 border-4 border-[#d5dde2]" />
            <DialogTitle>
              Opening <em>the payment</em>
            </DialogTitle>
            <DialogText>It opens on top of this page.</DialogText>
          </div>
        )}
        {status === 'closed' && (
          <>
            <DialogTitle>
              No <em>worries</em>
            </DialogTitle>
            <DialogText>You weren’t charged. You’re still on {currentPlan}.</DialogText>
            <div className="grid gap-2">
              <Button tone="cobalt" size="lg" onClick={() => void onPay(purchase)}>
                Open it again
              </Button>
              <Button size="lg" onClick={onClose}>
                Stay on {currentPlan}
              </Button>
            </div>
          </>
        )}
        {status === 'failed' && (
          <>
            <DialogTitle>
              That payment <em>didn’t work</em>
            </DialogTitle>
            <DialogText>Nothing was taken. Try another card, or another way to pay.</DialogText>
            <div className="grid gap-2">
              <Button tone="cobalt" size="lg" onClick={() => void onPay(purchase)}>
                Try again
              </Button>
              <Button size="lg" onClick={onClose}>
                Not now
              </Button>
            </div>
          </>
        )}
        {status === 'confirming' && (
          <>
            <DialogTitle>
              Almost <em>there</em>
            </DialogTitle>
            <DialogText>
              Your bank is still confirming. {purchase.isAdding ? 'The new places appear' : `${name} turns on`} without
              you, so you can carry on.
            </DialogText>
            <div className="grid gap-2">
              {orderId && (
                <Button size="lg" onClick={() => void onVerify(purchase, orderId)}>
                  Check again
                </Button>
              )}
              <Button tone="plain" size="lg" onClick={onClose}>
                Close
              </Button>
            </div>
          </>
        )}
        {status === 'paid' && purchase.isAdding && (
          <div className="text-center">
            <DialogTitle>
              There’s <em>room now</em>
            </DialogTitle>
            <DialogText>Send your invite link to whoever joins you.</DialogText>
            <Link to="/d/workspace" className={buttonStyle({ tone: 'cobalt', size: 'lg', className: 'w-full' })}>
              Get the link
            </Link>
          </div>
        )}
        {status === 'paid' && !purchase.isAdding && (
          <div className="text-center">
            <img src={art} alt="" width={400} height={330} className="mx-auto w-[170px]" />
            <DialogTitle>
              Welcome <em>to {name}</em>
            </DialogTitle>
            <DialogText>Record as many as you like, up to 2 hours each.</DialogText>
            <Link to="/d" className={buttonStyle({ tone: 'cobalt', size: 'lg', className: 'w-full' })}>
              Record something
            </Link>
          </div>
        )}
      </DialogPanel>
    </AlertDialog.Root>
  )
}
