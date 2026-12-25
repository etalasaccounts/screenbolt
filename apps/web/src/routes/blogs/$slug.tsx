import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { getBlogPost, listBlogPosts, summarize } from '#/features/blog/blog.ts'
import { BlogArticle } from '#/features/blog/blog-article.tsx'
import { Footer } from '#/features/site-layout/footer.tsx'
import { SiteHeader } from '#/features/site-layout/site-header.tsx'
import { pageHead } from '#/shared/config/page-head.ts'

// Runs on the server, so that the browser does not download every article.
const getPostPage = createServerFn()
  .validator(z.object({ slug: z.string() }))
  .handler(({ data: { slug } }) => {
    const post = getBlogPost(slug)
    if (!post) throw notFound()

    const others = listBlogPosts().filter((other) => other.slug !== slug)
    return { post, related: others.slice(0, 3).map(summarize) }
  })

export const Route = createFileRoute('/blogs/$slug')({
  loader: ({ params }) => getPostPage({ data: params }),
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { post } = loaderData
    const { title, description, keywords } = post.seo
    const path = `/blogs/${post.slug}`
    return pageHead({
      title,
      description,
      path,
      keywords,
      author: post.author.name,
      category: post.category,
      share: {
        type: 'article',
        title,
        description,
        path,
        image: { url: `/blog/${post.slug}-og.png`, width: 1200, height: 630, alt: post.imageAlt },
        publishedAt: post.publishedAt,
        modifiedAt: post.updatedAt,
        author: post.author.name,
      },
    })
  },
  component: BlogPostPage,
})

function BlogPostPage() {
  const { post, related } = Route.useLoaderData()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.seo.description,
    image: [`https://screenbolt.com/blog/${post.slug}-og.png`, `https://screenbolt.com${post.coverImage}`],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    keywords: post.seo.keywords.join(', '),
    articleSection: post.category,
    author: { '@type': 'Organization', name: post.author.name, url: 'https://screenbolt.com' },
    publisher: {
      '@type': 'Organization',
      name: 'Screenbolt',
      logo: { '@type': 'ImageObject', url: 'https://screenbolt.com/logo.svg' },
    },
    mainEntityOfPage: `https://screenbolt.com/blogs/${post.slug}`,
  }

  return (
    <div className="min-h-screen bg-[#f5f5f2] text-[#090b0c]">
      {/** biome-ignore lint/security/noDangerouslySetInnerHtml: Search engines read this JSON, and it comes from our own files. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />

      <BlogArticle post={post} related={related} />

      <Footer />
    </div>
  )
}
