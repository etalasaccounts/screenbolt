import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { WorkspaceService } from '#/features/workspaces/workspace.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

export const Route = createFileRoute('/api/workspace/$workspaceId/leave')({
  server: {
    handlers: {
      POST: async ({ params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          await WorkspaceService.leaveWorkspace(user.id, params.workspaceId)
          return ok(null)
        } catch (error) {
          return handleApiError(error, 'POST /api/workspace/$workspaceId/leave')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
