import { useState } from 'react'
import { Enter } from './enter.tsx'
import { HeartIcon, NextIcon, PreviousIcon } from './icons.tsx'
import { CONTAINER, Heading, Shards, StartFree, Tagline } from './parts.tsx'

const QUOTES = [
  {
    text: 'I record a quick walkthrough instead of a 30-minute call. Clients love it, and I get my day back.',
    name: 'Amara Reed',
    initials: 'AR',
    role: 'Founder',
  },
  {
    text: 'We replaced half our standups with Screenbolt videos. The team is faster and nobody misses a beat.',
    name: 'Maya Chen',
    initials: 'MC',
    role: 'Head of Product',
  },
  {
    text: 'Bug reports finally make sense. A 20-second recording beats a paragraph of ‘it’s broken’.',
    name: 'Dan Silva',
    initials: 'DS',
    role: 'Engineering Lead',
  },
]

export function Testimonials() {
  const [shown, setShown] = useState(0)
  const move = (step: number) => setShown((shown + step + QUOTES.length) % QUOTES.length)
  const button = 'pressable flex size-[46px] items-center justify-center rounded-full [--press:.93] hover:opacity-85'

  return (
    <section className={`${CONTAINER} pt-22 md:pt-24`}>
      <Enter className="grid gap-10 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-14">
        <div className="flex flex-col justify-between gap-12">
          <div>
            <Tagline icon={<HeartIcon className="size-[15px]" />}>Less chasing. More doing.</Tagline>
            <Heading
              lead="Trusted by people"
              emphasis="who’d rather show it."
              breakLine="desktop"
              className="mt-5 mb-7 text-[clamp(40px,4.03vw,58px)]"
            />
            <StartFree />
          </div>
          <div className="bg-fog w-full max-w-[298px] rounded-3xl p-6">
            <p className="mb-[34px] text-base">Minutes watched</p>
            <p className="font-serif text-[62px] leading-none tracking-[-0.025em]">1.2M</p>
          </div>
        </div>

        <div className="relative flex flex-col justify-between gap-14 overflow-hidden rounded-[30px] bg-linear-[200deg,#b3d9f7,#e6f3fd] px-[22px] py-[26px] md:p-11">
          <Shards className="w-4/5 opacity-58" />
          <div className="relative">
            <span
              aria-hidden="true"
              className="text-cobalt block h-13 font-serif text-[130px] leading-[.8] tracking-[-0.025em]"
            >
              ”
            </span>
            {/* All quotes share one cell, so the height does not change between them. */}
            <div aria-live="polite" className="mt-4.5 grid">
              {QUOTES.map((quote, index) => (
                <blockquote
                  key={quote.name}
                  className={`col-start-1 row-start-1 text-[clamp(24px,2.5vw,35px)] leading-[1.24] tracking-[-0.025em] ${index === shown ? '' : 'invisible'}`}
                >
                  {quote.text}
                </blockquote>
              ))}
            </div>
          </div>
          <div className="relative flex flex-wrap items-end justify-between gap-2">
            <div className="grid">
              {QUOTES.map((quote, index) => (
                <p
                  key={quote.name}
                  className={`col-start-1 row-start-1 flex items-center gap-3 self-end justify-self-start rounded-[20px] bg-white py-3.5 pr-4 pl-3.5 text-base leading-[1.35] md:gap-3.5 md:pr-[22px] ${index === shown ? '' : 'invisible'}`}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#1d4b34] text-[17px] text-white"
                  >
                    {quote.initials}
                  </span>
                  <span>
                    {quote.name}
                    <br />
                    <span className="text-ash text-sm">{quote.role}</span>
                  </span>
                </p>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous quote"
                onClick={() => move(-1)}
                className={`border-ink/20 border ${button}`}
              >
                <PreviousIcon />
              </button>
              <button type="button" aria-label="Next quote" onClick={() => move(1)} className={`bg-white ${button}`}>
                <NextIcon />
              </button>
            </div>
          </div>
        </div>
      </Enter>
    </section>
  )
}
