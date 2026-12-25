import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { WorkspaceService } from '#/features/workspaces/workspace.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

export const Route = createFileRoute('/api/workspace/invite')({
  server: {
    handlers: {
      POST: async () => {
        try {
          const user = await getCurrentUser()
          if (!user) {
            return fail('Unauthorized', 'UNAUTHORIZED', 401)
          }
          if (!user.activeWorkspaceId) {
            return fail('No active workspace', 'NOT_FOUND', 404)
          }

          const invite = await WorkspaceService.createInvite(user.id, user.activeWorkspaceId)
          return ok(invite, 201)
        } catch (error) {
          return handleApiError(error, 'POST /api/workspace/invite')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
