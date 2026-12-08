// Grabs a single frame from a video URL as a JPEG blob, for the library
// grid's thumbnail. Used by both the editor's save-destination adapter
// (recorded/edited videos) and the plain file-upload button. Best-effort:
// any failure just means no thumbnail, never a failed upload.
//
// Also used on the watch page to backfill a cover for an already-uploaded
// recording, which means a remote CDN URL: `crossOrigin = "anonymous"` keeps
// the canvas untainted (the Bunny pull zone serves CORS headers). It's a
// no-op for the blob: URLs the upload paths pass.
//
// The frame is downscaled to MAX_WIDTH: the same image is the share link's
// og:image, and some scrapers (WhatsApp notably) silently drop large images.
const MAX_WIDTH = 1280;

export function captureThumbnail(videoUrl: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.crossOrigin = "anonymous";

    let settled = false;
    const finish = (result: Blob | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      video.removeAttribute("src");
      video.load();
      resolve(result);
    };

    const timeoutId = setTimeout(() => finish(null), 6000);

    video.addEventListener("error", () => finish(null));
    video.addEventListener(
      "loadedmetadata",
      () => {
        // A couple seconds in avoids capturing a black/blank first frame.
        video.currentTime = Math.min(2, (video.duration || 4) / 4);
      },
      { once: true },
    );
    video.addEventListener(
      "seeked",
      () => {
        try {
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, MAX_WIDTH / (video.videoWidth || 1));
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          if (canvas.width === 0 || canvas.height === 0) return finish(null);
          const ctx = canvas.getContext("2d");
          if (!ctx) return finish(null);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => finish(blob), "image/jpeg", 0.82);
        } catch {
          finish(null);
        }
      },
      { once: true },
    );

    video.src = videoUrl;
  });
}
