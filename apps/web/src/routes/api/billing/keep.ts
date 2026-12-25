import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { BillingService } from '#/features/billing/billing.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

export const Route = createFileRoute('/api/billing/keep')({
  server: {
    handlers: {
      POST: async () => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          return ok(await BillingService.keepSubscription(user.id))
        } catch (error) {
          return handleApiError(error, 'POST /api/billing/keep')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
