import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { AuthService } from '#/features/accounts/auth.service.ts'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const passwordSchema = z.object({ currentPassword: z.string(), newPassword: z.string().min(8).max(200) })

export const Route = createFileRoute('/api/user/password')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          const parsed = passwordSchema.safeParse(await request.json())
          if (!parsed.success) return fail('Use at least 8 characters.', 'VALIDATION_ERROR', 400)

          const { currentPassword, newPassword } = parsed.data
          const isChanged = await AuthService.changePassword(user.id, currentPassword, newPassword)
          if (!isChanged) return fail('That’s not your current password.', 'WRONG_PASSWORD', 403)
          return ok(null)
        } catch (error) {
          return handleApiError(error, 'POST /api/user/password')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
