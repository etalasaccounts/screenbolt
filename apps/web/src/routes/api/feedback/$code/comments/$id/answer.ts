import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { forOtherSites, preflight, readVisitorToken } from '#/features/website-feedback/public-endpoint.ts'
import { VisitorService } from '#/features/website-feedback/visitor.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const answerSchema = z.object({ verdict: z.enum(['good', 'not_yet']) })
const idSchema = z.uuid()

export const Route = createFileRoute('/api/feedback/$code/comments/$id/answer')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const token = readVisitorToken(request)
          if (!token) return forOtherSites(fail('Unauthorized', 'UNAUTHORIZED', 401))
          const parsed = answerSchema.safeParse(await request.json())
          if (!parsed.success) return forOtherSites(fail('Invalid request body', 'BAD_REQUEST', 400))
          const id = idSchema.safeParse(params.id)
          if (!id.success) return forOtherSites(fail('Comment not found', 'NOT_FOUND', 404))

          await VisitorService.answer(params.code, token, id.data, parsed.data.verdict)
          return forOtherSites(ok(null))
        } catch (error) {
          return forOtherSites(handleApiError(error, 'POST /api/feedback/[code]/comments/[id]/answer'))
        }
      },
      OPTIONS: preflight,
      ANY: methodNotAllowed,
    },
  },
})
