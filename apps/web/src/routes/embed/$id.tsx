import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { canOpenVideo } from '#/features/videos/sharing/video-access.ts'
import { VideoService } from '#/features/videos/video.service.ts'
import { EmbedNotFound } from '#/features/videos/watching/embed-not-found.tsx'
import { EmbedPlayer } from '#/features/videos/watching/embed-player.tsx'
import { pageHead } from '#/shared/config/page-head.ts'

const getEmbedPage = createServerFn()
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: { id } }) => {
    const [video, user] = await Promise.all([VideoService.getVideo(id), getCurrentUser()])
    if (!video) throw notFound()
    if (!canOpenVideo(video, user?.id, getCookie)) return { isLocked: true as const, id: video.id }

    return { isLocked: false as const, title: video.title, videoUrl: video.videoUrl, thumbnailUrl: video.thumbnailUrl }
  })

export const Route = createFileRoute('/embed/$id')({
  validateSearch: z.object({
    autoplay: z.string().optional(),
    muted: z.string().optional(),
    loop: z.string().optional(),
    t: z.string().optional(),
  }),
  loader: ({ params }) => getEmbedPage({ data: params }),
  head: ({ loaderData }) =>
    pageHead({
      title: loaderData && !loaderData.isLocked ? loaderData.title : 'Recording',
      robots: { index: false, follow: false },
    }),
  notFoundComponent: EmbedNotFound,
  component: EmbedPage,
})

function EmbedPage() {
  const video = Route.useLoaderData()
  const search = Route.useSearch()

  if (video.isLocked) {
    // Browsers keep our cookie out of a frame on another site, so the PIN is entered on our own page.
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-3 bg-black px-6 text-center text-sm text-white/70">
        <p>This video is protected with a PIN.</p>
        <a
          href={`/watch/${video.id}`}
          target="_blank"
          rel="noopener"
          className="text-white underline underline-offset-2 transition-opacity [--focus-ring:#fff] hover:opacity-70"
        >
          Watch on Screenbolt
        </a>
      </div>
    )
  }

  // Treat "1" and "true" as ON
  const autoplay = search.autoplay === '1' || search.autoplay === 'true'
  const muted = search.muted === '1' || search.muted === 'true' || autoplay // Force muted when autoplay is on (browser requirement)
  const loop = search.loop === '1' || search.loop === 'true'

  // Parse start time
  let startTime: number | null = null
  if (search.t) {
    const parsed = Number(search.t)
    if (Number.isFinite(parsed) && parsed >= 0) {
      startTime = parsed
    }
  }

  return (
    <div className="fixed inset-0 bg-black">
      <EmbedPlayer
        videoUrl={video.videoUrl}
        thumbnailUrl={video.thumbnailUrl}
        title={video.title}
        autoplay={autoplay}
        muted={muted}
        loop={loop}
        startTime={startTime}
      />
    </div>
  )
}
