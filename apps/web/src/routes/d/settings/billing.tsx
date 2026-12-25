import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { BillingService } from '#/features/billing/billing.service.ts'
import { PlanPage } from '#/features/billing/plan-page.tsx'
import { SettingsHeader } from './-components/settings-header.tsx'

const getPlanPage = createServerFn().handler(async () => {
  const user = await getCurrentUser()
  if (!user) throw redirect({ to: '/login' })

  const [usage, subscription, team] = await Promise.all([
    BillingService.getUsage(user.id),
    BillingService.getUserSubscription(user.id),
    BillingService.getSeats(user.id),
  ])
  return {
    usage,
    team,
    isCancelled: subscription?.status === 'cancelling',
    payment: {
      clientKey: process.env.MIDTRANS_CLIENT_KEY ?? '',
      isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    },
  }
})

export const Route = createFileRoute('/d/settings/billing')({
  validateSearch: z.object({ plan: z.string().optional() }),
  loader: () => getPlanPage(),
  pendingComponent: PlanPageSkeleton,
  component: BillingPage,
})

function BillingPage() {
  const loaded = Route.useLoaderData()
  const { plan } = Route.useSearch()

  return (
    <div className={`mx-auto ${loaded.usage.plan === 'free' ? 'max-w-[980px]' : 'max-w-[860px]'}`}>
      <SettingsHeader page="plan" />
      <PlanPage {...loaded} startWith={plan === 'pro' || plan === 'business' ? plan : null} />
    </div>
  )
}

function PlanPageSkeleton() {
  return (
    <div className="mx-auto max-w-[980px]">
      <SettingsHeader page="plan" />
      <div
        role="status"
        aria-label="Loading your plan"
        className="bg-mist mt-8 h-[106px] animate-pulse rounded-[28px]"
      />
    </div>
  )
}
