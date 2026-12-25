import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '#/features/accounts/session'
import { WorkspaceService } from '#/features/workspaces/workspace.service'
import { fail, handleApiError, ok } from '#/shared/http/api-response'
import { methodNotAllowed } from '#/shared/http/method-not-allowed'

export const Route = createFileRoute('/api/workspace/$workspaceId/')({
  server: {
    handlers: {
      DELETE: async ({ params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          await WorkspaceService.deleteWorkspace(user.id, params.workspaceId)
          return ok(null)
        } catch (error) {
          return handleApiError(error, 'DELETE /api/workspace/$workspaceId/')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
