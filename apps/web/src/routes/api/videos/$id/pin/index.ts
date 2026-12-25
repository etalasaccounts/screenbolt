import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { PinService } from '#/features/videos/sharing/pin.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const schema = z.object({ enabled: z.boolean() })

export const Route = createFileRoute('/api/videos/$id/pin/')({
  server: {
    handlers: {
      PUT: async ({ request, params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          const { id } = params
          const parsed = schema.safeParse(await request.json())
          if (!parsed.success) return fail('Invalid request body', 'BAD_REQUEST', 400)

          const video = await PinService.setPin(user.id, id, parsed.data.enabled)
          return ok({ pin: video.pin, pinEnabled: video.pinEnabled }, 200)
        } catch (err) {
          return handleApiError(err, 'PUT /api/videos/[id]/pin')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
