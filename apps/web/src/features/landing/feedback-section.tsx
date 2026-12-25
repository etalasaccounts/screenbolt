import lake from '#/shared/ui/images/lake.jpg?w=800;1400&format=avif;webp&as=picture'
import feedbackArt from './art/website-feedback.svg'
import { CardDeck, type DeckCard } from './card-deck.tsx'
import { DoneDrawing, PickUpDrawing, PointDrawing, SendDrawing } from './drawings/feedback.tsx'
import { Enter } from './enter.tsx'
import grass from './images/grass.webp?w=627&format=avif;webp&as=picture'
import sky from './images/sky.webp?w=627&format=avif;webp&as=picture'
import { CardPhoto, CardTitle, DRAWING_CARD, SectionIntro, Shards } from './parts.tsx'

/** The photos cover 500 px in height, so even a narrow card draws them 700 px wide. */
const PHOTO_SIZES = '(max-width: 1023px) 100vw, 700px'

const CARDS: DeckCard[] = [
  {
    id: 'point',
    className: `${DRAWING_CARD} h-[500px] bg-[#cfe6f8] [--rest:5.5deg] [--tilt:1.8deg] [--x:-7px] [--y:6px] lg:col-span-7`,
    content: (
      <>
        <CardPhoto photo={sky} sizes={PHOTO_SIZES} className="object-[50%_40%]" />
        <CardTitle step={1}>Point</CardTitle>
        <PointDrawing />
      </>
    ),
  },
  {
    id: 'send-it-anywhere',
    className: `${DRAWING_CARD} h-[500px] bg-[#2f6478] [--rest:-6deg] [--tilt:-2.2deg] [--x:-6px] [--y:3px] lg:col-span-5`,
    content: (
      <>
        <CardPhoto photo={lake} sizes={PHOTO_SIZES} className="object-[50%_60%]" />
        <div className="absolute inset-0 bg-linear-to-b from-[#04283e]/42 to-[#04283e]/12 to-40%" />
        <CardTitle step={2} color="white">
          Send it anywhere
        </CardTitle>
        <SendDrawing />
      </>
    ),
  },
  {
    id: 'pick-up',
    className: `${DRAWING_CARD} h-[500px] bg-cobalt [--rest:7.5deg] [--tilt:1.4deg] [--x:6px] [--y:12px] lg:col-span-5`,
    content: (
      <>
        <CardTitle step={3} color="white">
          Pick up
        </CardTitle>
        <PickUpDrawing />
      </>
    ),
  },
  {
    id: 'done',
    className: `${DRAWING_CARD} h-[500px] bg-[#5d8a4e] [--rest:-4deg] [--tilt:-1.8deg] [--x:-10px] [--y:14px] lg:col-span-7`,
    content: (
      <>
        <CardPhoto photo={grass} sizes={PHOTO_SIZES} />
        <div className="absolute inset-0 bg-[#123416]/12" />
        <CardTitle step={4} color="white">
          Done
        </CardTitle>
        <DoneDrawing />
      </>
    ),
  },
]

export function FeedbackSection() {
  return (
    <section id="website-feedback" className="px-3.5">
      <div className="bg-fog relative overflow-hidden rounded-4xl px-4 py-14 md:px-10 md:py-18">
        <Shards className="w-[52%]" />
        <div className="relative mx-auto max-w-[1200px]">
          <Enter>
            <SectionIntro
              art={feedbackArt}
              label="Website feedback"
              labelClassName="bg-white"
              lead="They point at it."
              emphasis="You get all of it."
              text="Clients comment right on the page. You see exactly what they mean."
            />
          </Enter>
          <Enter>
            <CardDeck label="Website feedback" cards={CARDS} className="mt-13" buttonClassName="bg-white" />
          </Enter>
        </div>
      </div>
    </section>
  )
}
