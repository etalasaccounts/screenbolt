import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { PinGate } from '#/features/videos/sharing/pin-gate.tsx'
import { canOpenVideo } from '#/features/videos/sharing/video-access.ts'
import { buildVideoShareMetadata } from '#/features/videos/sharing/video-metadata.ts'
import { VideoService } from '#/features/videos/video.service.ts'
import { countExternalViewers } from '#/features/videos/video.ts'
import { serializeComments } from '#/features/videos/watching/comments/serialize-comments.ts'
import { ViewTracker } from '#/features/videos/watching/view-tracker.tsx'
import { WatchEvent } from '#/features/videos/watching/watch-event.tsx'
import { WatchSkeleton } from '#/features/videos/watching/watch-skeleton.tsx'
import takenDown from '#/shared/ui/art/taken-down.svg'
import { buttonStyle } from '#/shared/ui/button.tsx'
import sea from '#/shared/ui/images/sea.jpg?w=960;1800&format=avif;webp&as=picture'
import { MessagePage } from '#/shared/ui/message-page.tsx'
import { PhotoPage } from '#/shared/ui/photo-page.tsx'
import { shellQuery, useShell } from './-components/shell-query.ts'
import { WatchVideo } from './-components/watch-video.tsx'

/** Everything returned here reaches the browser, so it lists each field instead of passing the row on. */
const getWatchPage = createServerFn()
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: { id } }) => {
    const [video, user] = await Promise.all([VideoService.getVideoWithComments(id), getCurrentUser()])
    if (!video) throw notFound()

    // Until a visitor enters the PIN, nothing about the video may reach the browser.
    if (!canOpenVideo(video, user?.id, getCookie)) return { isLocked: true as const, id: video.id }

    const isOwner = user?.id === video.user.id
    return {
      isLocked: false as const,
      video: {
        id: video.id,
        title: video.title,
        videoUrl: video.videoUrl,
        thumbnailUrl: video.thumbnailUrl,
        duration: video.duration,
        createdAt: video.createdAt,
        isPublic: video.isPublic,
        pinEnabled: video.pinEnabled,
        pin: isOwner ? video.pin : null,
        owner: { name: video.user.name ?? 'Someone', image: video.user.avatarUrl },
      },
      comments: serializeComments(video.comments, user?.id),
      // The owner opening their own recording is not an audience.
      viewerCount: countExternalViewers(video.videoViews, video.user.id),
      isOwner,
    }
  })

export const Route = createFileRoute('/watch/$id')({
  loader: async ({ params, context }) => {
    const [page, shell] = await Promise.all([
      getWatchPage({ data: params }),
      context.queryClient.ensureQueryData(shellQuery),
    ])
    return { page, shell }
  },
  head: ({ loaderData }) =>
    buildVideoShareMetadata(loaderData?.page.isLocked ? lockedVideo(loaderData.page.id) : loaderData?.page.video),
  pendingComponent: WatchSkeleton,
  notFoundComponent: TakenDown,
  component: WatchPage,
})

/** The preview card of a video with a PIN shows none of its details. */
function lockedVideo(id: string) {
  return { id, title: '', thumbnailUrl: null, isPublic: false, pinEnabled: true }
}

function WatchPage() {
  const loaded = Route.useLoaderData()
  const shell = useShell(loaded.shell)
  if (!loaded.page.isLocked) return <WatchVideo key={loaded.page.video.id} page={loaded.page} shell={shell} />

  return (
    <PhotoPage
      photo={sea}
      photoClassName="object-[50%_50%]"
      shade={null}
      logoClassName="brightness-0"
      aside={
        !shell && (
          <a href="/login" className={buttonStyle({ tone: 'white' })}>
            Log in
          </a>
        )
      }
    >
      <ViewTracker videoId={loaded.page.id} />
      <WatchEvent hasPin />
      <PinGate videoId={loaded.page.id} />
    </PhotoPage>
  )
}

function TakenDown() {
  return (
    <MessagePage
      art={takenDown}
      title={
        <>
          This video <em>was taken down</em>
        </>
      }
      text="Ask whoever sent the link if there’s a new one."
    >
      <a href="/" className={buttonStyle({ size: 'lg' })}>
        What is Screenbolt?
      </a>
    </MessagePage>
  )
}
