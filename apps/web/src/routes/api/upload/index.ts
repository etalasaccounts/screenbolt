import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser, getCurrentUserOrToken } from '#/features/accounts/session.ts'
import { assertDurationAllowed, assertVideoQuota } from '#/features/billing/plans.ts'
import { UploadService } from '#/features/videos/upload/upload.service.ts'
import { ApiError } from '#/shared/http/errors.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'
import { VENDOR_CALL_TIMEOUT_MS } from '#/shared/http/time-limits.ts'

/**
 * Note this is not the effective ceiling on Vercel, which rejects any request
 * body over 4.5MB before the handler runs. Web clients slice anything larger
 * into parts (src/shared/upload/chunked-upload.ts); this guard only still matters for
 * callers that post whole files, i.e. the Chrome extension.
 */
const MAX_SIZE = 500 * 1024 * 1024

/**
 * Simple upload endpoint: accepts a single multipart `video` file (plus
 * optional `title`, `duration` fields and an optional
 * `thumbnail` image), stores it to Bunny CDN, and creates a video record
 * in the active workspace.
 *
 * For large files, use the chunked flow instead:
 *   POST /api/upload/init → PUT /api/upload/part (xN) → POST /api/upload/complete
 */
function trackUmamiEvent(event: string, data: Record<string, string>) {
  const websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID
  if (!websiteId) return
  fetch('https://cloud.umami.is/api/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'event', payload: { website: websiteId, name: event, data } }),
    signal: AbortSignal.timeout(VENDOR_CALL_TIMEOUT_MS),
  }).catch(() => {})
}

export const Route = createFileRoute('/api/upload/')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const isExtension = request.headers.get('authorization')?.startsWith('Bearer sbt_') ?? false
          let user = await getCurrentUser()
          if (!user) user = await getCurrentUserOrToken(request)
          if (!user) return Response.json({ success: false, error: 'Unauthorized', details: null }, { status: 401 })
          if (!user.activeWorkspaceId)
            return Response.json({ success: false, error: 'No active workspace', details: null }, { status: 400 })

          if (!UploadService.checkStorageConfiguration()) {
            return Response.json(
              {
                success: false,
                error:
                  'Storage is not configured (BUNNY_STORAGE_ZONE/BUNNY_STORAGE_ACCESS_KEY/BUNNY_PULL_ZONE_HOST missing)',
                details: null,
              },
              { status: 503 },
            )
          }

          await assertVideoQuota(user.id)

          const formData = await request.formData()

          const video = formData.get('video')
          if (!(video instanceof File)) {
            return Response.json({ success: false, error: 'No video file provided', details: null }, { status: 400 })
          }
          if (video.size > MAX_SIZE) {
            return Response.json(
              {
                success: false,
                error: `File too large (${(video.size / 1024 / 1024).toFixed(1)}MB). Use the chunked upload API.`,
                details: 'FILE_TOO_LARGE',
              },
              { status: 413 },
            )
          }

          const title = (formData.get('title') as string) || undefined
          const duration = formData.get('duration') ? Number(formData.get('duration')) : null
          if (duration && !Number.isNaN(duration)) {
            await assertDurationAllowed(user.id, duration)
          }

          // Optional thumbnail
          let thumbnail: File | null = null
          const thumbnailField = formData.get('thumbnail')
          if (thumbnailField instanceof File && thumbnailField.type.startsWith('image/')) {
            thumbnail = thumbnailField
          }

          const result = await UploadService.uploadSimple(
            video,
            user.id,
            user.activeWorkspaceId,
            title,
            duration && !Number.isNaN(duration) ? duration : null,
            thumbnail,
          )

          trackUmamiEvent('video-saved', { source: isExtension ? 'extension' : 'web' })
          return Response.json(
            { success: true, url: result.url, video: result.video, service: 'bunny' },
            { status: 201 },
          )
        } catch (error) {
          if (error instanceof ApiError) {
            return Response.json({ success: false, error: error.message, details: null }, { status: error.status })
          }
          console.error('POST /api/upload', error)
          return Response.json({ success: false, error: 'Internal server error', details: null }, { status: 500 })
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
