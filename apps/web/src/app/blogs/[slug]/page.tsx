import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SiteHeader } from "#/features/site-layout/site-header";
import { Footer } from "#/features/site-layout/footer";
import { BlogArticle } from "#/features/blog/blog-article";
import { getBlogPost, listBlogPosts, listBlogSlugs } from "#/features/blog/blog";

export function generateStaticParams() {
  return listBlogSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};

  const url = `https://screenbolt.com/blogs/${post.slug}`;
  const ogImage = `/blog/${post.slug}-og.png`;

  return {
    title: post.seo.title,
    description: post.seo.description,
    keywords: post.seo.keywords,
    authors: [{ name: post.author.name }],
    category: post.category,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "article",
      title: post.seo.title,
      description: post.seo.description,
      url,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author.name],
      images: [{ url: ogImage, width: 1200, height: 630, alt: post.imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.seo.title,
      description: post.seo.description,
      images: [ogImage],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const related = listBlogPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seo.description,
    image: [
      `https://screenbolt.com/blog/${post.slug}-og.png`,
      `https://screenbolt.com${post.coverImage}`,
    ],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    keywords: post.seo.keywords.join(", "),
    articleSection: post.category,
    author: { "@type": "Organization", name: post.author.name, url: "https://screenbolt.com" },
    publisher: {
      "@type": "Organization",
      name: "Screenbolt",
      logo: { "@type": "ImageObject", url: "https://screenbolt.com/logo.svg" },
    },
    mainEntityOfPage: `https://screenbolt.com/blogs/${post.slug}`,
  };

  return (
    <div className="min-h-screen bg-[#f5f5f2] text-[#090b0c]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />

      <BlogArticle post={post} related={related} />

      <Footer />
    </div>
  );
}
