import type { Metadata } from "next";

import { SiteHeader } from "#/features/site-layout/site-header";
import { Footer } from "#/features/site-layout/footer";
import { BlogIndex } from "#/features/blog/blog-index";
import { listBlogPosts } from "#/features/blog/blog";

export const metadata: Metadata = {
  title: "Blog — Screen Recording Guides & Tips",
  description:
    "Guides, tips, and product notes on screen recording, async communication, and sharing HD video with your team — from the people building Screenbolt.",
  alternates: {
    canonical: "https://screenbolt.com/blogs",
  },
  openGraph: {
    type: "website",
    title: "Screenbolt Blog — Screen Recording Guides & Tips",
    description:
      "Guides, tips, and product notes on screen recording, async communication, and sharing HD video with your team.",
    url: "https://screenbolt.com/blogs",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1536,
        height: 1024,
        alt: "Screenbolt Blog — screen recording guides and tips",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Screenbolt Blog — Screen Recording Guides & Tips",
    description:
      "Guides, tips, and product notes on screen recording, async communication, and sharing HD video with your team.",
    images: ["/opengraph-image.png"],
  },
};

export default function BlogsPage() {
  const posts = listBlogPosts();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Screenbolt Blog",
    url: "https://screenbolt.com/blogs",
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: `https://screenbolt.com/blogs/${post.slug}`,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
    })),
  };

  return (
    <div className="min-h-screen bg-[#f5f5f2] text-[#090b0c]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />

      <BlogIndex posts={posts} />

      <Footer />
    </div>
  );
}
