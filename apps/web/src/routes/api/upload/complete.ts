import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser, getCurrentUserOrToken } from '#/features/accounts/session.ts'
import { assertDurationAllowed, assertVideoQuota } from '#/features/billing/plans.ts'
import { UploadService } from '#/features/videos/upload/upload.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const completeSchema = z.object({
  uploadId: z.string().min(1),
  key: z.string().min(1),
  pathname: z.string().min(1),
  parts: z.array(z.object({ etag: z.string(), partNumber: z.number().int().positive() })).min(1),
  title: z.string().max(200).optional(),
  duration: z.number().nonnegative().optional().nullable(),
  thumbnailUrl: z.string().url().optional().nullable(),
})

export const Route = createFileRoute('/api/upload/complete')({
  server: {
    handlers: {
      /**
       * Chunked upload — step 3. Finalizes the multipart upload and creates the
       * video record in the active workspace.
       */
      POST: async ({ request }) => {
        // The server log only records a request once it finishes, so a stall here
        // is otherwise completely invisible: no line, no error, and a client stuck
        // at the last percentage it saw. These markers make the stalling step
        // identifiable from the log alone.
        const startedAt = Date.now()
        const since = () => `${Date.now() - startedAt}ms`
        console.info('[POST /api/upload/complete] received')

        try {
          let user = await getCurrentUser()
          if (!user) user = await getCurrentUserOrToken(request)
          console.info(`[POST /api/upload/complete] authenticated after ${since()}`)
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No active workspace', 'VALIDATION_ERROR', 400)

          if (!UploadService.checkStorageConfiguration()) {
            return fail(
              'Storage is not configured (BUNNY_STORAGE_ZONE/BUNNY_STORAGE_ACCESS_KEY/BUNNY_PULL_ZONE_HOST missing)',
              'SERVICE_UNAVAILABLE',
              503,
            )
          }

          await assertVideoQuota(user.id)

          const body = await request.json()
          const parsed = completeSchema.safeParse(body)
          if (!parsed.success) {
            return fail('Validation error', 'VALIDATION_ERROR', 400)
          }

          if (parsed.data.duration != null) {
            await assertDurationAllowed(user.id, parsed.data.duration)
          }

          const result = await UploadService.completeChunkedUpload(
            parsed.data.uploadId,
            parsed.data.pathname,
            parsed.data.parts,
            user.id,
            user.activeWorkspaceId,
            parsed.data.title,
            parsed.data.duration ?? null,
            parsed.data.thumbnailUrl ?? null,
          )

          console.info(`[POST /api/upload/complete] assembled and recorded after ${since()}`)

          return ok({ url: result.url, video: result.video, service: 'bunny' })
        } catch (error) {
          return handleApiError(error, 'POST /api/upload/complete')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
