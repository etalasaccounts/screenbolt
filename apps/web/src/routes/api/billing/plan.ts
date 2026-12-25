import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser, getCurrentUserOrToken } from '#/features/accounts/session.ts'
import { BillingService } from '#/features/billing/billing.service.ts'
import { fail, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

export const Route = createFileRoute('/api/billing/plan')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          let user = await getCurrentUser()
          // The extension reads the limits with its device token.
          if (!user) user = await getCurrentUserOrToken(request)
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          const [{ plan, limits }, subscription] = await Promise.all([
            BillingService.getUserPlanWithLimits(user.id),
            BillingService.getUserSubscription(user.id),
          ])

          return ok({
            plan,
            limits,
            subscription: subscription
              ? { status: subscription.status, currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null }
              : null,
          })
        } catch (error) {
          console.error('GET /api/billing/plan error:', error)
          return fail('Internal server error', 'INTERNAL_ERROR', 500)
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
