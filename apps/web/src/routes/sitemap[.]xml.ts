import { createFileRoute } from "@tanstack/react-router";

import { listBlogPosts } from "#/features/blog/blog";
import { VideoService } from "#/features/videos/video.service";
import { siteUrl } from "#/shared/config/site";

type SitemapEntry = { path: string; updatedAt: Date; frequency: "weekly" | "monthly" | "yearly"; priority: number };

function toXml({ path, updatedAt, frequency, priority }: SitemapEntry): string {
  return `<url>
<loc>${siteUrl}${path}</loc>
<lastmod>${updatedAt.toISOString()}</lastmod>
<changefreq>${frequency}</changefreq>
<priority>${priority}</priority>
</url>
`;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const videos = await VideoService.listPublicVideos();
        const now = new Date();
        const entries: SitemapEntry[] = [
          { path: "", updatedAt: now, frequency: "weekly", priority: 1 },
          { path: "/blogs", updatedAt: now, frequency: "weekly", priority: 0.8 },
          { path: "/privacy", updatedAt: now, frequency: "yearly", priority: 0.5 },
          { path: "/terms", updatedAt: now, frequency: "yearly", priority: 0.5 },
          ...listBlogPosts().map(({ slug, updatedAt }) => ({
            path: `/blogs/${slug}`,
            updatedAt: new Date(updatedAt),
            frequency: "monthly" as const,
            priority: 0.7,
          })),
          ...videos.map(({ id, updatedAt }) => ({
            path: `/watch/${id}`,
            updatedAt,
            frequency: "monthly" as const,
            priority: 0.6,
          })),
        ];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(toXml).join("")}</urlset>
`;
        // Shared caches keep it for an hour, so new public videos appear within that time.
        return new Response(xml, {
          headers: {
            "content-type": "application/xml",
            "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate",
          },
        });
      },
    },
  },
});
