import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { forOtherSites, preflight, readVisitorToken } from '#/features/website-feedback/public-endpoint.ts'
import { VisitorService } from '#/features/website-feedback/visitor.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const idSchema = z.uuid()

export const Route = createFileRoute('/api/feedback/$code/comments/$id/seen')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const token = readVisitorToken(request)
          if (!token) return forOtherSites(fail('Unauthorized', 'UNAUTHORIZED', 401))
          const id = idSchema.safeParse(params.id)
          if (!id.success) return forOtherSites(fail('Comment not found', 'NOT_FOUND', 404))

          await VisitorService.markSeen(params.code, token, id.data)
          return forOtherSites(ok(null))
        } catch (error) {
          return forOtherSites(handleApiError(error, 'POST /api/feedback/[code]/comments/[id]/seen'))
        }
      },
      OPTIONS: preflight,
      ANY: methodNotAllowed,
    },
  },
})
