import { createFileRoute } from '@tanstack/react-router'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { VideoService } from '#/features/videos/video.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

export const Route = createFileRoute('/api/videos/$id/comments/$commentId')({
  server: {
    handlers: {
      /** People take back only their own comments. The replies go too. */
      DELETE: async ({ params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          const isDeleted = await VideoService.deleteComment(params.id, params.commentId, user.id)
          if (!isDeleted) return fail('Comment not found', 'NOT_FOUND', 404)
          return ok(null)
        } catch (error) {
          return handleApiError(error, 'DELETE /api/videos/[id]/comments/[commentId]')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
