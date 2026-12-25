import { Link } from '@tanstack/react-router'
import { lazy, Suspense, useRef, useState } from 'react'
import { VisitorFrame } from '#/features/site-layout/visitor-frame.tsx'
import { AgainIcon, BackIcon, CommentIcon, ShareIcon } from '#/features/videos/icons.tsx'
import { CopyButton } from '#/features/videos/sharing/copy-button.tsx'
import { watchUrl } from '#/features/videos/sharing/share-links.ts'
import { ThumbnailBackfill } from '#/features/videos/upload/thumbnail-backfill.tsx'
import type { SerializedComment } from '#/features/videos/watching/comments/comment-item.tsx'
import { CommentSection } from '#/features/videos/watching/comments/comment-section.tsx'
import { VideoPlayer } from '#/features/videos/watching/player/video-player.tsx'
import { VideoTitle } from '#/features/videos/watching/video-title.tsx'
import { ViewTracker } from '#/features/videos/watching/view-tracker.tsx'
import { WatchEvent } from '#/features/videos/watching/watch-event.tsx'
import { formatShortDate } from '#/shared/format.ts'
import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button } from '#/shared/ui/button.tsx'
import { LinkIcon } from '#/shared/ui/icons.tsx'
import { AppShell } from './app-shell.tsx'
import type { Shell } from './shell-query.ts'

// Most people come to watch, so the dialog loads when someone opens it.
const ShareDialog = lazy(async () => {
  const { ShareDialog: Dialog } = await import('#/features/videos/sharing/share-dialog.tsx')
  return { default: Dialog }
})

export interface WatchPageData {
  video: {
    id: string
    title: string
    videoUrl: string
    thumbnailUrl: string | null
    duration: number | null
    createdAt: Date
    isPublic: boolean
    pinEnabled: boolean
    pin: string | null
    owner: { name: string; image: string | null }
  }
  comments: SerializedComment[]
  viewerCount: number
  isOwner: boolean
}

/** The video with its comments. Without a shell, the viewer has no account. */
export function WatchVideo({ page, shell }: { page: WatchPageData; shell: Shell | null }) {
  const { video, comments, viewerCount, isOwner } = page
  const [isSharing, setSharing] = useState(false)
  const [isWriting, setWriting] = useState(false)
  const commentRef = useRef<HTMLTextAreaElement>(null)

  function saySomething() {
    if (document.fullscreenElement) void document.exitFullscreen()
    if (!shell) setWriting(true)
    commentRef.current?.focus()
  }

  const content = (
    <>
      <ViewTracker videoId={video.id} />
      {!isOwner && <WatchEvent hasPin={false} />}
      {/* Recordings uploaded without a cover, such as from the extension, get one the first time
          their owner opens them, so that the preview card of the link shows a real frame. */}
      {isOwner && !video.thumbnailUrl && video.videoUrl && (
        <ThumbnailBackfill videoId={video.id} videoUrl={video.videoUrl} />
      )}
      {shell && (
        <Link
          to="/d"
          className="text-ash hover:text-ink focus-visible:outline-cobalt mb-3 -ml-1 hidden h-9 items-center gap-2 rounded-full px-2 text-[15px] focus-visible:outline-2 md:inline-flex"
        >
          <BackIcon width={14} height={14} />
          Videos
        </Link>
      )}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="min-w-0 lg:flex-[2.4]">
          <VideoPlayer
            src={video.videoUrl}
            poster={video.thumbnailUrl}
            title={video.title}
            duration={video.duration}
            createdAt={video.createdAt}
            renderEnd={isOwner ? null : (replay) => <EndActions onSay={saySomething} onReplay={replay} />}
          />
          <div className="mt-5 flex flex-col justify-between gap-4 px-1.5 md:mt-6 md:flex-row md:items-start">
            <div className="min-w-0 flex-1">
              <VideoTitle videoId={video.id} title={video.title} editable={isOwner} />
              <p className="text-ash mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-base leading-[1.3]">
                <Avatar name={video.owner.name} image={video.owner.image} className="size-8 text-xs" />
                <span suppressHydrationWarning>
                  {video.owner.name}, {formatShortDate(video.createdAt.toISOString())}
                </span>
                {shell && (
                  <span className="text-ink rounded-full bg-[#dff3cf] px-3 py-1.5 text-[15px] leading-none">
                    {watchedBy(viewerCount)}
                  </span>
                )}
              </p>
            </div>
            {/* A visitor got the link from someone else, and has nothing to share from here. */}
            {shell && (
              <div className="flex gap-2">
                <Button size="lg" onClick={() => setSharing(true)} className="max-md:hidden">
                  <ShareIcon width={18} height={18} />
                  Share
                </Button>
                <CopyButton
                  tone="cobalt"
                  size="lg"
                  className="flex-1"
                  getText={() => watchUrl(video.id)}
                  onCopied={() => window.umami?.track('video-shared', { has_pin: video.pinEnabled })}
                  onBlocked={() => setSharing(true)}
                >
                  <LinkIcon width={18} height={18} />
                  Copy link
                </CopyButton>
              </div>
            )}
          </div>
        </div>
        <section
          aria-label="Comments"
          className={`min-w-0 lg:max-w-[420px] lg:min-w-[330px] lg:flex-1 ${shell ? 'bg-fog rounded-[28px] px-3 pt-5 pb-3 md:px-4 md:pt-6 md:pb-4' : ''}`}
        >
          <CommentSection
            videoId={video.id}
            comments={comments}
            isAuthenticated={shell !== null}
            isWriting={isWriting || shell !== null}
            inputRef={commentRef}
          />
        </section>
      </div>
      {isSharing && (
        <Suspense>
          <ShareDialog video={video} isOwner={isOwner} onClose={() => setSharing(false)} />
        </Suspense>
      )}
    </>
  )

  if (!shell) return <VisitorFrame>{content}</VisitorFrame>
  return (
    <AppShell
      shell={shell}
      mobileAction={
        <Button size="icon" aria-label="Share" onClick={() => setSharing(true)}>
          <ShareIcon />
        </Button>
      }
    >
      {content}
    </AppShell>
  )
}

const smallOnPhone = 'max-md:h-11 max-md:px-4 max-md:text-[15px]'

function EndActions({ onSay, onReplay }: { onSay: () => void; onReplay: () => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button tone="cobalt" size="lg" onClick={onSay} className={smallOnPhone}>
        <CommentIcon />
        Say something
      </Button>
      <Button tone="white" size="lg" onClick={onReplay} className={smallOnPhone}>
        <AgainIcon />
        Watch again
      </Button>
    </div>
  )
}

function watchedBy(count: number): string {
  if (count === 0) return 'Nobody has watched yet'
  return count === 1 ? '1 person watched' : `${count.toLocaleString('en-US')} people watched`
}
