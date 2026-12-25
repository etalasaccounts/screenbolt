import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { CommentService } from '#/features/website-feedback/comment.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const changesSchema = z.object({
  status: z.enum(['new', 'doing', 'done']).optional(),
  assigneeId: z.string().nullable().optional(),
})
const idSchema = z.uuid()

export const Route = createFileRoute('/api/feedback-comments/$id/')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const id = idSchema.safeParse(params.id)
          if (!id.success) return fail('Comment not found', 'NOT_FOUND', 404)

          return ok(await CommentService.getComment(user.activeWorkspaceId, id.data))
        } catch (error) {
          return handleApiError(error, 'GET /api/feedback-comments/[id]')
        }
      },
      PATCH: async ({ request, params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const parsed = changesSchema.safeParse(await request.json())
          if (!parsed.success) return fail('Invalid request body', 'BAD_REQUEST', 400)
          const id = idSchema.safeParse(params.id)
          if (!id.success) return fail('Comment not found', 'NOT_FOUND', 404)

          await CommentService.updateComment(user.activeWorkspaceId, id.data, parsed.data)
          return ok(null)
        } catch (error) {
          return handleApiError(error, 'PATCH /api/feedback-comments/[id]')
        }
      },
      DELETE: async ({ request, params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const id = idSchema.safeParse(params.id)
          if (!id.success) return fail('Comment not found', 'NOT_FOUND', 404)

          const isVisitorBlocked = new URL(request.url).searchParams.get('block') === 'true'
          await CommentService.deleteComment(user.activeWorkspaceId, id.data, isVisitorBlocked)
          return ok(null)
        } catch (error) {
          return handleApiError(error, 'DELETE /api/feedback-comments/[id]')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
