import meadow from '#/shared/ui/images/meadow.jpg?w=800;1400&format=avif;webp&as=picture'
import aiArt from './art/ai-teammates.svg'
import { CardDeck, type DeckCard } from './card-deck.tsx'
import { CallDrawing, NotesDrawing } from './drawings/call.tsx'
import { Enter } from './enter.tsx'
import daisy from './images/daisy.webp?w=480;736&format=avif;webp&as=picture'
import { CardPhoto, CardTitle, CONTAINER, DRAWING_CARD, SectionIntro } from './parts.tsx'

const CARDS: DeckCard[] = [
  {
    id: 'joins-the-call',
    className: `${DRAWING_CARD} h-[440px] bg-[#8fbcf0] [--rest:3.4deg] [--tilt:-1.6deg] [--x:5px] [--y:5px] lg:col-span-8`,
    content: (
      <>
        <CardPhoto photo={meadow} sizes="(max-width: 1023px) 100vw, 800px" />
        <CardTitle>Joins the call</CardTitle>
        <CallDrawing />
      </>
    ),
  },
  {
    id: 'takes-notes',
    className: `${DRAWING_CARD} h-[440px] bg-[#5aa9ea] [--rest:3.8deg] [--tilt:1.8deg] [--x:5px] [--y:5px] lg:col-span-4`,
    content: (
      <>
        <CardPhoto photo={daisy} sizes="(max-width: 1023px) 100vw, 400px" className="object-[50%_52%]" />
        <CardTitle>Takes notes</CardTitle>
        <NotesDrawing />
      </>
    ),
  },
]

export function AiSection() {
  return (
    <section id="ai-teammates" className="max-md:overflow-x-clip">
      <div className={`${CONTAINER} pt-20 md:pt-[104px]`}>
        <Enter>
          <SectionIntro
            art={aiArt}
            label="AI teammates"
            isComingSoon
            lead="It joins the call."
            emphasis="It takes the notes."
            text="A teammate that joins client calls and remembers what was said."
          />
        </Enter>
        <Enter>
          <CardDeck label="AI teammates" cards={CARDS} className="card-deck-pair mt-11" />
        </Enter>
      </div>
    </section>
  )
}
