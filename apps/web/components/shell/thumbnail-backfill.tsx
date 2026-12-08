"use client";

import { useEffect, useRef } from "react";

import { backfillThumbnail } from "@/lib/client/backfill-thumbnail";

/**
 * Rendered on the watch page only for the owner of a video that has no
 * thumbnail. Grabs a frame in the background and saves it, so the share
 * link's preview (og:image / twitter:image) shows the recording itself.
 */
export function ThumbnailBackfill({ videoId, videoUrl }: { videoId: string; videoUrl: string }) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    void backfillThumbnail(videoId, videoUrl);
  }, [videoId, videoUrl]);

  return null;
}
