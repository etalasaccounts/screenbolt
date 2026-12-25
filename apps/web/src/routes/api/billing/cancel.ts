import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { BillingService } from '#/features/billing/billing.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

export const Route = createFileRoute('/api/billing/cancel')({
  server: {
    handlers: {
      POST: async () => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          const result = await BillingService.cancelSubscription(user.id)
          if (!result.cancelled) return fail('No active subscription to cancel', 'NOT_FOUND', 404)

          return ok(result)
        } catch (error) {
          return handleApiError(error, 'POST /api/billing/cancel')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
