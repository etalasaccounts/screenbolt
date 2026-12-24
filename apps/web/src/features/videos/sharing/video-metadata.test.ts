import { describe, expect, it } from "vitest";

import { buildVideoShareMetadata } from "./video-metadata";

const base = {
  id: "abc",
  title: "Bug repro on checkout",
  thumbnailUrl: "https://cdn.example.com/thumbnails/abc.jpg",
  isPublic: false,
  pinEnabled: false,
};

/** The tags as a flat record, such as { title, robots, "og:title", ... }. */
function tags(video: Parameters<typeof buildVideoShareMetadata>[0]): Record<string, string> {
  return Object.fromEntries(
    buildVideoShareMetadata(video).meta.map((tag) =>
      "title" in tag ? ["title", tag.title] : ["name" in tag ? tag.name : tag.property, tag.content],
    ),
  );
}

describe("buildVideoShareMetadata", () => {
  it("uses the video title and cover frame for a link-shared (non-public) video", () => {
    expect(tags(base)).toMatchObject({
      title: "Bug repro on checkout — Screenbolt",
      "og:title": "Bug repro on checkout",
      "og:image": base.thumbnailUrl,
      "twitter:card": "summary_large_image",
      "twitter:title": "Bug repro on checkout",
      "twitter:image": base.thumbnailUrl,
      robots: "noindex, nofollow",
    });
  });

  it("does not give a cover frame the size of the site image", () => {
    expect(tags(base)).not.toHaveProperty("og:image:width");
  });

  it("lets public videos be indexed", () => {
    expect(tags({ ...base, isPublic: true }).robots).toBe("index, follow");
  });

  it("falls back to the site image but keeps the video title when there is no thumbnail", () => {
    expect(tags({ ...base, thumbnailUrl: null })).toMatchObject({
      "og:title": "Bug repro on checkout",
      "og:image": "https://screenbolt.com/opengraph-image.png",
      "twitter:image": "https://screenbolt.com/opengraph-image.png",
    });
  });

  it("does not leak title or frame for PIN-protected videos", () => {
    const protectedVideo = { ...base, isPublic: true, pinEnabled: true };
    const serialized = JSON.stringify(buildVideoShareMetadata(protectedVideo));
    expect(serialized).not.toContain("Bug repro");
    expect(serialized).not.toContain(base.thumbnailUrl);
    expect(tags(protectedVideo).robots).toBe("noindex, nofollow");
  });

  it("handles a missing video", () => {
    expect(tags(null).title).toBe("Recording Not Found — Screenbolt");
  });
});
