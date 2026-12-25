import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

import { listBlogPosts, summarize } from '#/features/blog/blog.ts'
import { BlogIndex } from '#/features/blog/blog-index.tsx'
import { Footer } from '#/features/site-layout/footer.tsx'
import { SiteHeader } from '#/features/site-layout/site-header.tsx'
import { pageHead, siteImage } from '#/shared/config/page-head.ts'

// Runs on the server, so that the browser does not download every article.
const getPosts = createServerFn().handler(() => listBlogPosts().map(summarize))

export const Route = createFileRoute('/blogs/')({
  loader: () => getPosts(),
  head: () =>
    pageHead({
      title: 'Blog — Screen Recording Guides & Tips',
      description:
        'Guides, tips, and product notes on screen recording, async communication, and sharing HD video with your team — from the people building Screenbolt.',
      path: '/blogs',
      share: {
        type: 'website',
        title: 'Screenbolt Blog — Screen Recording Guides & Tips',
        description:
          'Guides, tips, and product notes on screen recording, async communication, and sharing HD video with your team.',
        path: '/blogs',
        image: { ...siteImage, alt: 'Screenbolt Blog — screen recording guides and tips' },
      },
    }),
  component: BlogsPage,
})

function BlogsPage() {
  const posts = Route.useLoaderData()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Screenbolt Blog',
    url: 'https://screenbolt.com/blogs',
    blogPost: posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      url: `https://screenbolt.com/blogs/${post.slug}`,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
    })),
  }

  return (
    <div className="min-h-screen bg-[#f5f5f2] text-[#090b0c]">
      {/** biome-ignore lint/security/noDangerouslySetInnerHtml: Search engines read this JSON, and it comes from our own files. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />

      <BlogIndex posts={posts} />

      <Footer />
    </div>
  )
}
