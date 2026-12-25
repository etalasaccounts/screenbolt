import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser, getCurrentUserOrToken } from '#/features/accounts/session.ts'
import { CommentService } from '#/features/website-feedback/comment.service.ts'
import { newCommentSchema, readCommentForm } from '#/features/website-feedback/comment-form.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const filterSchema = z.object({
  status: z.enum(['new', 'doing', 'done']).optional(),
  websiteId: z.string().optional(),
  assigneeId: z.string().optional(),
  cursor: z.string().max(100).optional(),
})

const commentSchema = newCommentSchema.extend({ websiteId: z.string() })

export const Route = createFileRoute('/api/feedback-comments/')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const parsed = filterSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
          if (!parsed.success) return fail('Invalid filter', 'BAD_REQUEST', 400)

          return ok(await CommentService.listComments(user.activeWorkspaceId, parsed.data))
        } catch (error) {
          return handleApiError(error, 'GET /api/feedback-comments')
        }
      },
      POST: async ({ request }) => {
        try {
          let user = await getCurrentUser()
          // The extension comments with its device token.
          if (!user) user = await getCurrentUserOrToken(request)
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const form = await readCommentForm(request, commentSchema)
          if (!form) return fail('Invalid request body', 'BAD_REQUEST', 400)

          return ok(
            await CommentService.addComment(user.activeWorkspaceId, user.id, form.comment, form.screenshot),
            201,
          )
        } catch (error) {
          return handleApiError(error, 'POST /api/feedback-comments')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
