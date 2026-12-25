import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { BillingService } from '#/features/billing/billing.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const bodySchema = z.object({
  order_id: z.string(),
  transaction_status: z.string(),
  status_code: z.string(),
  gross_amount: z.string(),
  signature_key: z.string(),
  transaction_id: z.string(),
})

export const Route = createFileRoute('/api/billing/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json()
          const parsed = bodySchema.safeParse(body)
          if (!parsed.success) return fail('Invalid payload', 'VALIDATION_ERROR', 400)

          const { valid } = await BillingService.handleWebhookNotification(parsed.data)
          if (!valid) return fail('Invalid signature', 'FORBIDDEN', 403)

          return ok({ ok: true })
        } catch (error) {
          return handleApiError(error, 'POST /api/billing/webhook')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
