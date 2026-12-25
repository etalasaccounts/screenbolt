import { createFileRoute } from '@tanstack/react-router'
import { setCookie } from '@tanstack/react-start/server'
import { z } from 'zod'
import { PinService } from '#/features/videos/sharing/pin.service.ts'
import { PIN_COOKIE_OPTIONS, pinCookieName, pinCookieValue } from '#/features/videos/sharing/video-access.ts'
import { VideoService } from '#/features/videos/video.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const schema = z.object({ pin: z.string() })

export const Route = createFileRoute('/api/videos/$id/pin/verify')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const { id } = params
          const parsed = schema.safeParse(await request.json())
          if (!parsed.success) return fail('Invalid request body', 'BAD_REQUEST', 400)

          const video = await VideoService.getVideo(id)
          if (!video) return fail('Not found', 'NOT_FOUND', 404)
          if (!video.pinEnabled || !video.pin) return ok({}, 200)

          // Vercel sets this header itself, so a visitor cannot choose it.
          const address = request.headers.get('x-real-ip') ?? 'unknown'
          const isCorrect = await PinService.isCorrectPin({ id: video.id, pin: video.pin }, parsed.data.pin, address)
          if (!isCorrect) return fail('Incorrect PIN', 'INCORRECT_PIN', 401)

          setCookie(pinCookieName(video.id), pinCookieValue(video), PIN_COOKIE_OPTIONS)
          return ok({}, 200)
        } catch (err) {
          return handleApiError(err, 'POST /api/videos/[id]/pin/verify')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
