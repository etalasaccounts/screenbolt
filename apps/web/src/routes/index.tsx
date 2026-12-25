import { createFileRoute } from '@tanstack/react-router'
import { AiSection } from '#/features/landing/ai-section.tsx'
import { Cta } from '#/features/landing/cta.tsx'
import { Faq } from '#/features/landing/faq.tsx'
import { FeedbackSection } from '#/features/landing/feedback-section.tsx'
import { Hero } from '#/features/landing/hero.tsx'
import { LandingFooter } from '#/features/landing/landing-footer.tsx'
import { Overview } from '#/features/landing/overview.tsx'
import { Pricing } from '#/features/landing/pricing.tsx'
import { RecordSection } from '#/features/landing/record-section.tsx'
import { Testimonials } from '#/features/landing/testimonials.tsx'
import { pageHead } from '#/shared/config/page-head.ts'
import '#/features/landing/landing.css'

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
    <div className="landing text-ink bg-white text-[15px]">
      {/** biome-ignore lint/security/noDangerouslySetInnerHtml: Search engines read this JSON, and it comes from our own files. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main>
        <Hero />
        <Overview />
        <RecordSection />
        <FeedbackSection />
        <AiSection />
        <Testimonials />
        <Pricing />
        <Faq />
        <Cta />
      </main>
      <LandingFooter />
    </div>
  )
}
