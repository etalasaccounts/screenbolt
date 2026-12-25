import { createFileRoute } from '@tanstack/react-router'
import { Analytics } from '#/features/landing/analytics'
import { Cta } from '#/features/landing/cta'
import { Faq } from '#/features/landing/faq'
import { Hero } from '#/features/landing/hero'
import { How } from '#/features/landing/how'
import { Metrics } from '#/features/landing/metrics'
import { Pricing } from '#/features/landing/pricing'
import { Testimonials } from '#/features/landing/testimonials'
import { UseCases } from '#/features/landing/use-cases'
import { Footer } from '#/features/site-layout/footer'
import { pageHead } from '#/shared/config/page-head'

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Screenbolt',
  description:
    'Record your screen and share it in seconds. The fastest way to record your screen and share it with anyone.',
  url: 'https://screenbolt.com',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
}

export const Route = createFileRoute('/')({
  head: () =>
    pageHead({
      title: 'Free Screen Recorder & Instant Video Sharing',
      fullTitle: true,
      description:
        'Record your screen and share it instantly with a link. Screenbolt is a fast, free screen recorder and Loom alternative — HD quality, no download.',
      path: '/',
    }),
  component: Home,
})

function Home() {
  return (
    <>
      {/** biome-ignore lint/security/noDangerouslySetInnerHtml: Search engines read this JSON, and it comes from our own files. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main>
        <Hero />
        <Metrics />
        <UseCases />
        <Testimonials />
        <Analytics />
        <How />
        <Pricing />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </>
  )
}
