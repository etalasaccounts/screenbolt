import { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { VideoService } from "@/lib/services/video.service";
import { getCurrentUser } from "@/lib/auth/server-auth";
import { formatDate, formatDuration, getUserInitials } from "@/lib/client/format";
import { countExternalViewers } from "@/lib/shared/video";
import { canOpenVideo } from "@/lib/shared/video-access";
import { buildVideoShareMetadata } from "@/lib/shared/video-metadata";
import { VideoPlayer } from "@/components/shell/video-player";
import { ViewTracker } from "@/components/shell/view-tracker";
import { CommentSection, type SerializedComment } from "@/components/shell/comment-section";
import { CopyLinkButton } from "@/components/shell/copy-link-button";
import { ShareDialog } from "@/components/shell/share-dialog";
import { VideoTitle } from "@/components/shell/video-title";
import { ThumbnailBackfill } from "@/components/shell/thumbnail-backfill";
import { PinGate } from "@/components/shell/pin-gate";
import { WatchEvent } from "./_components/watch-event";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return buildVideoShareMetadata(await VideoService.getVideo(id));
}

type CommentUser = {
  id: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
};

type RawCommentRow = {
  id: string;
  content: string;
  createdAt: Date;
  user: CommentUser;
};

type RawTopLevelComment = RawCommentRow & { replies: RawCommentRow[] };

function serializeComments(comments: RawTopLevelComment[]): SerializedComment[] {
  return comments.map((c) => ({
    id: c.id,
    content: c.content,
    createdAt: c.createdAt.toISOString(),
    user: c.user,
    replies: c.replies.map((r) => ({
      id: r.id,
      content: r.content,
      createdAt: r.createdAt.toISOString(),
      user: r.user,
      replies: [],
    })),
  }));
}

export default async function WatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [video, user, cookieStore] = await Promise.all([
    VideoService.getVideoWithComments(id),
    getCurrentUser(),
    cookies(),
  ]);

  if (!video) notFound();

  const playbackUrl = video.videoUrl;
  const isOwner = user?.id === video.user.id;

  // The owner opening their own recording is not an audience.
  const viewerCount = countExternalViewers(video.videoViews, video.user.id);

  // Owner always bypasses PIN gate; viewers must enter PIN if enabled. Until
  // then nothing about the video may reach the browser, not even hidden.
  if (!canOpenVideo(video, user?.id, (name) => cookieStore.get(name)?.value)) {
    return (
      <div className="mx-auto max-w-4xl">
        <ViewTracker videoId={video.id} />
        <WatchEvent hasPin />
        <PinGate videoId={video.id} />
      </div>
    );
  }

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
        {user && (
          <div className="flex items-center gap-2">
            <CopyLinkButton videoId={video.id} pinEnabled={video.pinEnabled} />
            <ShareDialog
              videoId={video.id}
              isOwner={isOwner}
              initialIsPublic={video.isPublic}
              initialPinEnabled={video.pinEnabled}
              initialPin={isOwner ? video.pin : null}
            />
          </div>
        )}
      </div>

      <div className="mt-5">
        <VideoPlayer src={playbackUrl} poster={video.thumbnailUrl ?? undefined} title={video.title} />
      </div>

      <CommentSection videoId={video.id} comments={serializeComments(video.comments)} isAuthenticated={!!user} />
    </div>
  );
}
