import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { newCommentSchema, readCommentForm } from '#/features/website-feedback/comment-form.ts'
import { forOtherSites, preflight, readVisitorToken } from '#/features/website-feedback/public-endpoint.ts'
import { VisitorService } from '#/features/website-feedback/visitor.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const commentSchema = newCommentSchema.extend({ name: z.string().trim().min(1).max(100) })

export const Route = createFileRoute('/api/feedback/$code/comments/')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        try {
          const token = readVisitorToken(request)
          if (!token) return forOtherSites(fail('Unauthorized', 'UNAUTHORIZED', 401))

          return forOtherSites(ok(await VisitorService.listComments(params.code, token)))
        } catch (error) {
          return forOtherSites(handleApiError(error, 'GET /api/feedback/[code]/comments'))
        }
      },
      POST: async ({ request, params }) => {
        try {
          const token = readVisitorToken(request)
          if (!token) return forOtherSites(fail('Unauthorized', 'UNAUTHORIZED', 401))
          const form = await readCommentForm(request, commentSchema)
          if (!form) return forOtherSites(fail('Invalid request body', 'BAD_REQUEST', 400))
          // Vercel sets this header itself, so a visitor cannot choose it.
          const address = request.headers.get('x-real-ip') ?? 'unknown'

          return forOtherSites(
            ok(await VisitorService.sendComment(params.code, token, address, form.comment, form.screenshot), 201),
          )
        } catch (error) {
          return forOtherSites(handleApiError(error, 'POST /api/feedback/[code]/comments'))
        }
      },
      OPTIONS: preflight,
      ANY: methodNotAllowed,
    },
  },
})
