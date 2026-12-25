import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser, getCurrentUserOrToken } from '#/features/accounts/session.ts'
import { assertVideoQuota } from '#/features/billing/plans.ts'
import { UploadService } from '#/features/videos/upload/upload.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const initSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.string().optional(),
})

export const Route = createFileRoute('/api/upload/init')({
  server: {
    handlers: {
      /**
       * Chunked upload — step 1. Initializes a multipart upload session and returns
       * the identifiers the client needs to upload parts.
       */
      POST: async ({ request }) => {
        try {
          let user = await getCurrentUser()
          if (!user) user = await getCurrentUserOrToken(request)
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          if (!UploadService.checkStorageConfiguration()) {
            return fail(
              'Storage is not configured (BUNNY_STORAGE_ZONE/BUNNY_STORAGE_ACCESS_KEY/BUNNY_PULL_ZONE_HOST missing)',
              'SERVICE_UNAVAILABLE',
              503,
            )
          }

          const body = await request.json()
          const parsed = initSchema.safeParse(body)
          if (!parsed.success) {
            return fail('filename is required', 'VALIDATION_ERROR', 400)
          }

          // Checked again on completion. Checking here saves an upload that would be refused.
          await assertVideoQuota(user.id)

          const result = await UploadService.initChunkedUpload(parsed.data.filename, parsed.data.contentType)

          return ok({ uploadId: result.uploadId, key: result.key, pathname: result.pathname }, 201)
        } catch (error) {
          return handleApiError(error, 'POST /api/upload/init')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
