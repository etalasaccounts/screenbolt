import { describe, expect, it } from "vitest";

import { buildVideoShareMetadata } from "./video-metadata";

const base = {
  id: "abc",
  title: "Bug repro on checkout",
  thumbnailUrl: "https://cdn.example.com/thumbnails/abc.jpg",
  isPublic: false,
  pinEnabled: false,
};

describe("buildVideoShareMetadata", () => {
  it("uses the video title and cover frame for a link-shared (non-public) video", () => {
    const meta = buildVideoShareMetadata(base);
    expect(meta.title).toBe("Bug repro on checkout");
    expect(meta.openGraph).toMatchObject({
      title: "Bug repro on checkout",
      images: [{ url: base.thumbnailUrl }],
    });
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Bug repro on checkout",
      images: [base.thumbnailUrl],
    });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it("lets public videos be indexed", () => {
    expect(buildVideoShareMetadata({ ...base, isPublic: true }).robots).toEqual({ index: true, follow: true });
  });

  it("falls back to the site image but keeps the video title when there is no thumbnail", () => {
    const meta = buildVideoShareMetadata({ ...base, thumbnailUrl: null });
    expect(meta.openGraph).toMatchObject({
      title: "Bug repro on checkout",
      images: [{ url: "/opengraph-image.png" }],
    });
    expect(meta.twitter).toMatchObject({ images: ["/opengraph-image.png"] });
  });

  it("does not leak title or frame for PIN-protected videos", () => {
    const meta = buildVideoShareMetadata({ ...base, isPublic: true, pinEnabled: true });
    const serialized = JSON.stringify(meta);
    expect(serialized).not.toContain("Bug repro");
    expect(serialized).not.toContain(base.thumbnailUrl);
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it("handles a missing video", () => {
    expect(buildVideoShareMetadata(null).title).toBe("Recording Not Found");
  });
});
