import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { forOtherSites, preflight } from '#/features/website-feedback/public-endpoint.ts'
import { VisitorService } from '#/features/website-feedback/visitor.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const visitSchema = z.object({ host: z.string().max(253) })

export const Route = createFileRoute('/api/feedback/$code/visit')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const parsed = visitSchema.safeParse(await request.json())
          if (!parsed.success) return forOtherSites(fail('Invalid request body', 'BAD_REQUEST', 400))

          return forOtherSites(ok(await VisitorService.visit(params.code, parsed.data.host)))
        } catch (error) {
          return forOtherSites(handleApiError(error, 'POST /api/feedback/[code]/visit'))
        }
      },
      OPTIONS: preflight,
      ANY: methodNotAllowed,
    },
  },
})
