import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { UserService } from '#/features/accounts/user.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const profileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  avatarUrl: z.string().url().optional().nullable(),
})

export const Route = createFileRoute('/api/user/profile')({
  server: {
    handlers: {
      PATCH: async ({ request }) => {
        try {
          const user = await getCurrentUser()
          if (!user) {
            return fail('Unauthorized', 'UNAUTHORIZED', 401)
          }

          const body = await request.json()
          const parsed = profileSchema.safeParse(body)
          if (!parsed.success) {
            return fail('Invalid input', 'VALIDATION_ERROR', 400)
          }

          const updated = await UserService.updateProfile(user.id, parsed.data)

          return ok({ user: updated })
        } catch (error) {
          return handleApiError(error, 'PATCH /api/user/profile')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
