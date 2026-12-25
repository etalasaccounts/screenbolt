import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session'
import { CommentService } from '#/features/website-feedback/comment.service'
import { fail, handleApiError, ok } from '#/shared/http/api-response'
import { methodNotAllowed } from '#/shared/http/method-not-allowed'

const replySchema = z
  .object({ body: z.string().trim().max(5000), videoId: z.string().optional() })
  .refine(({ body, videoId }) => body || videoId)
const idSchema = z.uuid()

export const Route = createFileRoute('/api/feedback-comments/$id/replies')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const parsed = replySchema.safeParse(await request.json())
          if (!parsed.success) return fail('Invalid request body', 'BAD_REQUEST', 400)
          const id = idSchema.safeParse(params.id)
          if (!id.success) return fail('Comment not found', 'NOT_FOUND', 404)

          return ok(
            await CommentService.reply(user.activeWorkspaceId, id.data, { authorId: user.id, ...parsed.data }),
            201,
          )
        } catch (error) {
          return handleApiError(error, 'POST /api/feedback-comments/[id]/replies')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
