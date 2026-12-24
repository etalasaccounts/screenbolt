import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { VideoService } from "#/features/videos/video.service";
import { EmbedNotFound } from "#/features/videos/watching/embed-not-found";
import { EmbedPlayer } from "#/features/videos/watching/embed-player";
import { pageHead } from "#/shared/config/page-head";

const getEmbedPage = createServerFn()
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: { id } }) => {
    const video = await VideoService.getVideo(id);
    if (!video) throw notFound();
    return { title: video.title, videoUrl: video.videoUrl, thumbnailUrl: video.thumbnailUrl };
  });

export const Route = createFileRoute("/embed/$id")({
  validateSearch: z.object({
    autoplay: z.string().optional(),
    muted: z.string().optional(),
    loop: z.string().optional(),
    t: z.string().optional(),
  }),
  loader: ({ params }) => getEmbedPage({ data: params }),
  head: ({ loaderData }) =>
    pageHead({ title: loaderData?.title ?? "Recording", robots: { index: false, follow: false } }),
  notFoundComponent: EmbedNotFound,
  component: EmbedPage,
});

function EmbedPage() {
  const video = Route.useLoaderData();
  const search = Route.useSearch();

  // Treat "1" and "true" as ON
  const autoplay = search.autoplay === "1" || search.autoplay === "true";
  const muted = search.muted === "1" || search.muted === "true" || autoplay; // Force muted when autoplay is on (browser requirement)
  const loop = search.loop === "1" || search.loop === "true";

  // Parse start time
  let startTime: number | null = null;
  if (search.t) {
    const parsed = Number(search.t);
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
