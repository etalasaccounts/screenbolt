import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { UserService } from '#/features/accounts/user.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

export const Route = createFileRoute('/api/user/')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const user = await getCurrentUser()
          if (!user) {
            return fail('Unauthorized', 'UNAUTHORIZED', 401)
          }
          const userData = await UserService.getCurrentUser(user.id)
          return ok(userData)
        } catch (error) {
          return handleApiError(error, 'GET /api/user')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
