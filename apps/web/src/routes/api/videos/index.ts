import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { VideoService } from '#/features/videos/video.service.ts'
import { parseVideoCursor } from '#/features/videos/video.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const createVideoSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  videoUrl: z.string().url('Invalid video URL').optional(),
  thumbnailUrl: z.string().url('Invalid thumbnail URL').optional().nullable(),
  duration: z.number().nonnegative().optional().nullable(),
  source: z.enum(['local', 'bunny', 'drive', 'dropbox']).optional(),
  userTimestamp: z.string().optional(),
})

export const Route = createFileRoute('/api/videos/')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) {
            return fail('No active workspace', 'NO_ACTIVE_WORKSPACE', 400)
          }

          // `cursor` is the `nextCursor` of the page before.
          const { searchParams } = new URL(request.url)
          const cursor = searchParams.get('cursor')
          const after = cursor ? parseVideoCursor(cursor) : undefined
          if (after === null) return fail('Invalid cursor', 'VALIDATION_ERROR', 400)

          const search = searchParams.get('q')?.trim().slice(0, 200) || undefined
          return ok(await VideoService.listVideos(user.activeWorkspaceId, { after, search }))
        } catch (error) {
          return handleApiError(error, 'GET /api/videos')
        }
      },
      POST: async ({ request }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          const body = await request.json()
          const parsed = createVideoSchema.safeParse(body)
          if (!parsed.success) {
            return fail('Validation error', 'VALIDATION_ERROR', 400)
          }

          const workspaceId = user.activeWorkspaceId
          if (!workspaceId) return fail('No active workspace', 'NO_ACTIVE_WORKSPACE', 400)

          const video = await VideoService.createVideo({
            title: parsed.data.title,
            videoUrl: parsed.data.videoUrl ?? '',
            thumbnailUrl: parsed.data.thumbnailUrl ?? null,
            duration: parsed.data.duration ?? null,
            source: parsed.data.source ?? 'bunny',
            userId: user.id,
            workspaceId,
          })

          return ok(video, 201)
        } catch (error) {
          return handleApiError(error, 'POST /api/videos')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
