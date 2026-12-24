import { site, siteUrl } from "./site";

export type PageImage = { url: string; alt: string; width?: number; height?: number };

export type PageMeta = {
  title: string;
  /** Leaves out " — Screenbolt" after the title. */
  fullTitle?: boolean;
  description?: string;
  /** Path of the page, for the canonical link. */
  path?: string;
  robots?: { index: boolean; follow: boolean };
  keywords?: string[];
  author?: string;
  category?: string;
  /** Preview card in chat apps and social networks. Defaults to the card of the site. */
  share?: {
    type: "website" | "article" | "video.other";
    title: string;
    description: string;
    /** The site card has a shorter description for X. */
    twitterDescription?: string;
    path: string;
    image: PageImage;
    publishedAt?: string;
    modifiedAt?: string;
    author?: string;
  };
};

export const siteImage: PageImage = {
  url: "/opengraph-image.png",
  width: 1536,
  height: 1024,
  alt: "Screenbolt — Free screen recorder for instant HD video sharing",
};

const siteShare: NonNullable<PageMeta["share"]> = {
  type: "website",
  title: site.title,
  description:
    "Capture your screen and share it in seconds. Screenbolt is the fastest free screen recorder for instant HD video sharing — no download required.",
  twitterDescription:
    "Capture your screen and share it in seconds. The fastest free screen recorder for instant HD video sharing — no download required.",
  path: "/",
  image: siteImage,
};

const absolute = (path: string) => (path === "/" ? siteUrl : new URL(path, siteUrl).href);

/** Turns the facts about a page into the tags that a route returns from `head`. */
export function pageHead(page: PageMeta) {
  const share = page.share ?? siteShare;
  const image = share.image;

  const named: Record<string, string | undefined> = {
    description: page.description,
    keywords: page.keywords?.join(","),
    author: page.author,
    category: page.category,
    robots: page.robots && `${page.robots.index ? "index" : "noindex"}, ${page.robots.follow ? "follow" : "nofollow"}`,
    googlebot: page.robots && `${page.robots.index ? "index" : "noindex"}, ${page.robots.follow ? "follow" : "nofollow"}`,
    "twitter:card": "summary_large_image",
    "twitter:title": share.title,
    "twitter:description": share.twitterDescription ?? share.description,
    "twitter:image": absolute(image.url),
  };
  const properties: Record<string, string | undefined> = {
    "og:title": share.title,
    "og:description": share.description,
    "og:url": absolute(share.path),
    "og:site_name": site.name,
    "og:locale": "en_US",
    "og:image": absolute(image.url),
    "og:image:width": image.width?.toString(),
    "og:image:height": image.height?.toString(),
    "og:image:alt": image.alt,
    "og:type": share.type,
    "article:published_time": share.publishedAt,
    "article:modified_time": share.modifiedAt,
    "article:author": share.author,
  };

  return {
    meta: [
      { title: page.fullTitle ? page.title : `${page.title} — ${site.name}` },
      ...Object.entries(named).flatMap(([name, content]) => (content ? [{ name, content }] : [])),
      ...Object.entries(properties).flatMap(([property, content]) => (content ? [{ property, content }] : [])),
    ],
    links: page.path ? [{ rel: "canonical", href: absolute(page.path) }] : [],
  };
}
