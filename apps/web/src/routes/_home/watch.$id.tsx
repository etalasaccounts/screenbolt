import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { z } from "zod";

import { getCurrentUser } from "#/features/accounts/session";
import { CopyLinkButton } from "#/features/videos/sharing/copy-link-button";
import { PinGate } from "#/features/videos/sharing/pin-gate";
import { ShareDialog } from "#/features/videos/sharing/share-dialog";
import { canOpenVideo } from "#/features/videos/sharing/video-access";
import { buildVideoShareMetadata } from "#/features/videos/sharing/video-metadata";
import { ThumbnailBackfill } from "#/features/videos/upload/thumbnail-backfill";
import { countExternalViewers } from "#/features/videos/video";
import { VideoService } from "#/features/videos/video.service";
import { CommentSection } from "#/features/videos/watching/comment-section";
import { serializeComments } from "#/features/videos/watching/serialize-comments";
import { WatchEvent } from "#/features/videos/watching/watch-event";
import { WatchSkeleton } from "#/features/videos/watching/watch-skeleton";
import { VideoPlayer } from "#/features/videos/watching/video-player";
import { VideoTitle } from "#/features/videos/watching/video-title";
import { ViewTracker } from "#/features/videos/watching/view-tracker";
import { formatDate, formatDuration, getUserInitials } from "#/shared/format";

/** Everything returned here reaches the browser, so it lists each field instead of passing the row on. */
const getWatchPage = createServerFn()
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: { id } }) => {
    const [video, user] = await Promise.all([VideoService.getVideoWithComments(id), getCurrentUser()]);
    if (!video) throw notFound();

    // Until a visitor enters the PIN, nothing about the video may reach the browser.
    if (!canOpenVideo(video, user?.id, getCookie)) return { isLocked: true as const, id: video.id };

    const isOwner = user?.id === video.user.id;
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
        user: { name: video.user.name, email: video.user.email },
      },
      comments: serializeComments(video.comments),
      // The owner opening their own recording is not an audience.
      viewerCount: countExternalViewers(video.videoViews, video.user.id),
      isOwner,
      isAuthenticated: user !== null,
    };
  });

export const Route = createFileRoute("/_home/watch/$id")({
  loader: ({ params }) => getWatchPage({ data: params }),
  head: ({ loaderData }) => buildVideoShareMetadata(loaderData?.isLocked ? lockedVideo(loaderData.id) : loaderData?.video),
  pendingComponent: WatchSkeleton,
  component: WatchPage,
});

/** The preview card of a video with a PIN shows none of its details. */
function lockedVideo(id: string) {
  return { id, title: "", thumbnailUrl: null, isPublic: false, pinEnabled: true };
}

function WatchPage() {
  const page = Route.useLoaderData();
  if (page.isLocked) {
    return (
      <div className="mx-auto max-w-4xl">
        <ViewTracker videoId={page.id} />
        <WatchEvent hasPin />
        <PinGate videoId={page.id} />
      </div>
    );
  }

  const { video, comments, viewerCount, isOwner, isAuthenticated } = page;

  return (
    <div className="mx-auto max-w-4xl">
      <ViewTracker videoId={video.id} />
      {!isOwner && <WatchEvent hasPin={false} />}
      {/* Recordings uploaded without a cover (e.g. from the extension) get one
          captured the first time their owner opens them, so the share link's
          preview card shows a real frame instead of the generic site image. */}
      {isOwner && !video.thumbnailUrl && video.videoUrl ? (
        <ThumbnailBackfill videoId={video.id} videoUrl={video.videoUrl} />
      ) : null}

      <div className="flex items-start justify-between gap-4">
        {/* flex-1 so the rename input (w-full) gets the real available width.
            Without it this column sizes to its content, and in edit mode that
            content is a bare <input> whose intrinsic width is ~20 characters --
            which collapsed the column and clipped the start of longer titles. */}
        <div className="min-w-0 flex-1">
          <VideoTitle videoId={video.id} title={video.title} editable={isOwner} />
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.875rem] text-[#090b0c]/50">
            <span className="flex items-center gap-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#090b0c] text-[0.5625rem] font-medium text-white">
                {getUserInitials(video.user.name ?? video.user.email ?? "?")}
              </span>
              {video.user.name ?? video.user.email ?? "Unknown"}
            </span>
            <span>·</span>
            <span>{formatDate(video.createdAt)}</span>
            {video.duration ? (
              <>
                <span>·</span>
                <span>{formatDuration(video.duration)}</span>
              </>
            ) : null}
            <span>·</span>
            <span>
              {viewerCount} {viewerCount === 1 ? "view" : "views"}
            </span>
          </div>
        </div>
        {/* Sharing controls are for people who have somewhere to share this to
            from inside Screenbolt. An anonymous visitor is the recipient of a
            share link, not a sharer -- they already have the URL in their
            address bar, and handing them an embed snippet would let them mount
            someone else's video on their own site. */}
        {isAuthenticated && (
          <div className="flex items-center gap-2">
            <CopyLinkButton videoId={video.id} pinEnabled={video.pinEnabled} />
            <ShareDialog
              videoId={video.id}
              isOwner={isOwner}
              initialIsPublic={video.isPublic}
              initialPinEnabled={video.pinEnabled}
              initialPin={video.pin}
            />
          </div>
        )}
      </div>

      <div className="mt-5">
        <VideoPlayer src={video.videoUrl} poster={video.thumbnailUrl ?? undefined} title={video.title} />
      </div>

      <CommentSection videoId={video.id} comments={comments} isAuthenticated={isAuthenticated} />
    </div>
  );
}
