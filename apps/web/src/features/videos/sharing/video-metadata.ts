import { pageHead, siteImage } from "#/shared/config/page-head";

/**
 * Link-preview metadata for a shared recording (/watch/$id).
 *
 * Chat apps (WhatsApp, Slack, Telegram, iMessage, X, ...) build the preview
 * card from og:* and twitter:* tags, which pageHead() writes together.
 *
 * A share link works whether or not the video is public: `isPublic` only
 * controls indexing (sitemap + robots), not who can open it. So the preview
 * shows the video's own title and cover frame either way. The one exception
 * is a PIN-protected video: the preview is visible to anyone the link is
 * forwarded to, so it must not leak the title or a frame of the content.
 */

const DESCRIPTION = "Watch this screen recording on Screenbolt.";

export type VideoMetadataInput = {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  isPublic: boolean;
  pinEnabled: boolean;
};

export function buildVideoShareMetadata(video: VideoMetadataInput | null | undefined) {
  if (!video) return pageHead({ title: "Recording Not Found", robots: { index: false, follow: false } });

  const path = `/watch/${video.id}`;
  const title = video.pinEnabled ? "Protected recording" : video.title;
  const description = video.pinEnabled ? "This screen recording is protected with a PIN." : DESCRIPTION;
  const image =
    video.thumbnailUrl && !video.pinEnabled
      ? { url: video.thumbnailUrl, alt: title }
      : { ...siteImage, alt: video.pinEnabled ? "Screenbolt" : title };
  const isIndexable = video.isPublic && !video.pinEnabled;

  return pageHead({
    title,
    description,
    path,
    robots: { index: isIndexable, follow: isIndexable },
    share: { type: "video.other", title, description, path, image },
  });
}
