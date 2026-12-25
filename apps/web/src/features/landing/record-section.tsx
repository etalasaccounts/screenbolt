import type { ReactNode } from 'react'
import meadow from '#/shared/ui/images/meadow.jpg?w=800;1400&format=avif;webp&as=picture'
import recordArt from './art/record.svg'
import { CardDeck, type DeckCard } from './card-deck.tsx'
import { FilmStripDrawing, FreeVideosDrawing, RecordingDrawing } from './drawings/record.tsx'
import { Enter } from './enter.tsx'
import { LinkIcon, LockIcon } from './icons.tsx'
import { CardPhoto, CardTitle, CONTAINER, DRAWING_CARD, SectionIntro } from './parts.tsx'

const SMALL_CARD = 'flex h-[250px] flex-col justify-between gap-4 overflow-hidden rounded-[28px] p-8 md:p-6.5'
const CHIP = 'flex h-[42px] items-center rounded-full bg-white text-[15px] whitespace-nowrap max-md:text-base'

const FREE_VIDEOS = 15

const CARDS: DeckCard[] = [
  {
    id: 'record',
    className: `${DRAWING_CARD} h-[440px] bg-[#8fbcf0] [--rest:-5deg] [--tilt:-1.6deg] [--x:-7px] [--y:6px] lg:col-span-7`,
    content: (
      <>
        <CardPhoto photo={meadow} sizes="(max-width: 1023px) 100vw, 700px" />
        <div className="absolute inset-0 bg-white/12" />
        <CardTitle>Record</CardTitle>
        <RecordingDrawing />
      </>
    ),
  },
  {
    id: 'crop-and-trim',
    className: `${DRAWING_CARD} h-[440px] bg-fog [--rest:6.5deg] [--tilt:2.2deg] [--x:9px] [--y:3px] lg:col-span-5`,
    content: (
      <>
        <CardTitle>Crop and trim</CardTitle>
        <FilmStripDrawing />
      </>
    ),
  },
  {
    id: 'link',
    className: `${SMALL_CARD} bg-linear-[200deg,#b9dcf7,#e3f1fc] [--rest:-8deg] [--tilt:-2.6deg] [--x:-4px] [--y:12px] lg:col-span-5`,
    content: (
      <>
        <div className="flex flex-wrap gap-1.5">
          <p className={`${CHIP} gap-2.5 px-4`}>
            <LinkIcon className="text-cobalt size-4.5" />
            screenbolt.com/k3v9
          </p>
          <p className={`${CHIP} gap-2 pr-[15px] pl-[13px]`}>
            <LockIcon className="text-cobalt size-[17px]" />
            PIN
          </p>
        </div>
        <Fact value="1 link" className="md:text-[56px]">
          is all a client
          <br />
          needs to watch
        </Fact>
      </>
    ),
  },
  {
    id: 'quote',
    className: `${SMALL_CARD} bg-fog [--rest:3.5deg] [--tilt:1.2deg] [--x:12px] [--y:14px] lg:col-span-4`,
    content: (
      <>
        <p className="font-serif text-[44px] leading-[1.14] tracking-[-0.025em] italic md:text-[33px]">
          “A 20-second recording beats a paragraph of ‘it’s broken’.”
        </p>
        <div className="text-ash flex items-center gap-3 leading-[1.35]">
          <span
            aria-hidden="true"
            className="bg-cobalt flex size-10 shrink-0 items-center justify-center rounded-full text-sm text-white"
          >
            DS
          </span>
          <p>
            Dan Silva
            <br />
            Engineering Lead
          </p>
        </div>
      </>
    ),
  },
  {
    id: 'free-videos',
    className: `${SMALL_CARD} bg-[#cfe6f8] [--rest:-3deg] [--tilt:-0.8deg] [--x:-12px] [--y:-6px] lg:col-span-3`,
    content: (
      <>
        <FreeVideosDrawing count={FREE_VIDEOS} />
        <Fact value={String(FREE_VIDEOS)} className="md:text-[64px]">
          free videos
          <br />
          to start
        </Fact>
      </>
    ),
  },
]

export function RecordSection() {
  return (
    <section id="record" className="max-md:overflow-x-clip">
      <div className={`${CONTAINER} py-20 md:pt-[104px] md:pb-24`}>
        <Enter>
          <SectionIntro
            art={recordArt}
            label="Record"
            lead="Talk them through it."
            emphasis="Skip the long email."
            text="Your screen, your face and your voice, in one link they can open anywhere."
          />
        </Enter>
        <Enter>
          <CardDeck label="Record" cards={CARDS} className="mt-11" />
        </Enter>
      </div>
    </section>
  )
}

function Fact({ value, className, children }: { value: string; className: string; children: ReactNode }) {
  return (
    <p className="flex items-center gap-3.5">
      <span className={`font-serif text-[104px] leading-none tracking-[-0.025em] whitespace-nowrap ${className}`}>
        {value}
      </span>
      <span className="text-ash text-[17px] leading-[1.35] md:text-sm">{children}</span>
    </p>
  )
}
