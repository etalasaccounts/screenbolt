import type { Metadata } from "next";

/**
 * Link-preview metadata for a shared recording (/watch/[id]).
 *
 * Chat apps (WhatsApp, Slack, Telegram, iMessage, X, ...) build the preview
 * card from og:* and twitter:* tags. Next merges metadata shallowly per key,
 * so the root layout's `twitter` block (generic Screenbolt title + image)
 * wins unless this page sets its own -- which is why every branch below sets
 * both `openGraph` and `twitter`.
 *
 * A share link works whether or not the video is public: `isPublic` only
 * controls indexing (sitemap + robots), not who can open it. So the preview
 * shows the video's own title and cover frame either way. The one exception
 * is a PIN-protected video: the preview is visible to anyone the link is
 * forwarded to, so it must not leak the title or a frame of the content.
 */

const SITE_URL = "https://screenbolt.com";
const DESCRIPTION = "Watch this screen recording on Screenbolt.";
const FALLBACK_IMAGE = {
  url: "/opengraph-image.png",
  width: 1536,
  height: 1024,
  alt: "Screenbolt",
};

export type VideoMetadataInput = {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  isPublic: boolean;
  pinEnabled: boolean;
};

export function buildVideoShareMetadata(video: VideoMetadataInput | null | undefined): Metadata {
  if (!video) {
    return {
      title: "Recording Not Found",
      robots: { index: false, follow: false },
    };
  }

  const url = `${SITE_URL}/watch/${video.id}`;
  const robots = video.isPublic ? { index: true, follow: true } : { index: false, follow: false };

  if (video.pinEnabled) {
    const title = "Protected recording";
    const description = "This screen recording is protected with a PIN.";
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "video.other",
        siteName: "Screenbolt",
        url,
        title,
        description,
        images: [FALLBACK_IMAGE],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [FALLBACK_IMAGE.url],
      },
      robots: { index: false, follow: false },
    };
  }

  const image = video.thumbnailUrl ? { url: video.thumbnailUrl, alt: video.title } : { ...FALLBACK_IMAGE, alt: video.title };

  return {
    title: video.title,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: {
      type: "video.other",
      siteName: "Screenbolt",
      url,
      title: video.title,
      description: DESCRIPTION,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: video.title,
      description: DESCRIPTION,
      images: [image.url],
    },
    robots,
  };
}
