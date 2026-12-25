import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { forOtherSites, preflight, readVisitorToken } from '#/features/website-feedback/public-endpoint.ts'
import { VisitorService } from '#/features/website-feedback/visitor.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const replySchema = z.object({ body: z.string().trim().min(1).max(5000) })
const idSchema = z.uuid()

export const Route = createFileRoute('/api/feedback/$code/comments/$id/replies')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const token = readVisitorToken(request)
          if (!token) return forOtherSites(fail('Unauthorized', 'UNAUTHORIZED', 401))
          const parsed = replySchema.safeParse(await request.json())
          if (!parsed.success) return forOtherSites(fail('Invalid request body', 'BAD_REQUEST', 400))
          const id = idSchema.safeParse(params.id)
          if (!id.success) return forOtherSites(fail('Comment not found', 'NOT_FOUND', 404))
          // Vercel sets this header itself, so a visitor cannot choose it.
          const address = request.headers.get('x-real-ip') ?? 'unknown'

          return forOtherSites(
            ok(await VisitorService.reply(params.code, token, address, id.data, parsed.data.body), 201),
          )
        } catch (error) {
          return forOtherSites(handleApiError(error, 'POST /api/feedback/[code]/comments/[id]/replies'))
        }
      },
      OPTIONS: preflight,
      ANY: methodNotAllowed,
    },
  },
})
