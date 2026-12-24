import { Metadata } from "next";
import { cookies } from "next/headers";
import { cache } from "react";
import { notFound } from "next/navigation";
import { VideoService } from "#/features/videos/video.service";
import { EmbedPlayer } from "#/features/videos/watching/embed-player";
import { getCurrentUser } from "#/features/accounts/session";
import { canOpenVideo } from "#/features/videos/sharing/video-access";

// Deduplicate VideoService.getVideo() calls within a single render (both
// generateMetadata and the page component call it). React's cache() ensures
// the second call reuses the first's result instead of hitting the DB twice.
const getVideoCached = cache((id: string) => VideoService.getVideo(id));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const video = await getVideoCached(id);

  return {
    title: video && !video.pinEnabled ? video.title : "Recording",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function EmbedPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const queryParams = await searchParams;

  const video = await getVideoCached(id);
  if (!video) {
    notFound();
  }

  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);
  if (!canOpenVideo(video, user?.id, (name) => cookieStore.get(name)?.value)) {
    // Browsers keep our cookie out of a frame on another site, so the PIN is entered on our own page.
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-3 bg-black px-6 text-center text-sm text-white/70">
        <p>This video is protected with a PIN.</p>
        <a href={`/watch/${video.id}`} target="_blank" rel="noopener" className="text-white underline underline-offset-2">
          Watch on Screenbolt
        </a>
      </div>
    );
  }

  // Parse query parameters
  const getParam = (param: string | string[] | undefined): string => {
    if (Array.isArray(param)) {
      return param[0] ?? "";
    }
    return param ?? "";
  };

  const autoplayParam = getParam(queryParams.autoplay);
  const mutedParam = getParam(queryParams.muted);
  const loopParam = getParam(queryParams.loop);
  const timeParam = getParam(queryParams.t);

  // Treat "1" and "true" as ON
  const autoplay = autoplayParam === "1" || autoplayParam === "true";
  const muted = mutedParam === "1" || mutedParam === "true" || autoplay; // Force muted when autoplay is on (browser requirement)
  const loop = loopParam === "1" || loopParam === "true";

  // Parse start time
  let startTime: number | null = null;
  if (timeParam) {
    const parsed = Number(timeParam);
    if (Number.isFinite(parsed) && parsed >= 0) {
      startTime = parsed;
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
  );
}
