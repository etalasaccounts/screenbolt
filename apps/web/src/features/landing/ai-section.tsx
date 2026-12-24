import aiArt from "./art/ai-teammates.svg";
import { CardDeck, type DeckCard } from "./card-deck";
import { Bolt, GLASS } from "./drawings";
import { CallCameraIcon, CameraIcon, HangUpIcon, MessageIcon, MicrophoneIcon, PlayIcon } from "./icons";
import ridge from "./images/ridge.jpg?w=800;1400&format=avif;webp&as=picture";
import yard from "./images/yard.webp?w=480;843&format=avif;webp&as=picture";
import { CONTAINER, PHOTO_CARD, PhotoCard, SectionIntro } from "./parts";

const CARDS: DeckCard[] = [
  {
    id: "joins-the-call",
    className: `${PHOTO_CARD} h-[440px] [--rest:3.4deg] [--tilt:-1.6deg] [--x:5px] [--y:5px] lg:col-span-8`,
    content: (
      <PhotoCard photo={ridge} sizes="(max-width: 1023px) 100vw, 800px" photoClassName="" badge={<CameraIcon className="size-[17px]" />} title="Joins the call">
        <CallDrawing />
      </PhotoCard>
    ),
  },
  {
    id: "ask-it",
    className: `${PHOTO_CARD} h-[440px] [--rest:3.8deg] [--tilt:1.8deg] [--x:5px] [--y:5px] lg:col-span-4`,
    content: (
      <PhotoCard photo={yard} sizes="(max-width: 1023px) 100vw, 400px" photoClassName="object-bottom" badge={<MessageIcon className="size-[17px]" />} title="Ask it">
        <ChatDrawing />
      </PhotoCard>
    ),
  },
];

export function AiSection() {
  return (
    <section id="ai-teammates" className="max-md:overflow-x-clip">
      <div className={`${CONTAINER} pt-20 md:pt-[104px]`}>
        <SectionIntro
          art={aiArt}
          label="AI teammates"
          isComingSoon
          lead="It was on the call."
          emphasis="Just ask it."
          text="A teammate that joins client calls and remembers what was said."
        />
        <CardDeck label="AI teammates" cards={CARDS} className="card-deck-pair mt-11" />
      </div>
    </section>
  );
}

function CallDrawing() {
  const person = "flex items-center justify-center rounded-[14px] bg-white";
  const initial = "flex size-11 items-center justify-center rounded-full bg-[#e9edef] text-[19px] leading-none";
  const control = "flex h-10 items-center justify-center rounded-full";
  return (
    <div
      role="img"
      aria-label="A video call. Maya is speaking, and Screenbolt is in the call with the team."
      className={`absolute top-[84px] left-1/2 w-[600px] max-w-[calc(100%-48px)] -translate-x-1/2 ${GLASS}`}
    >
      <div className="grid h-[290px] grid-cols-3 grid-rows-[minmax(0,1fr)_72px] gap-2.5 md:h-[250px] md:grid-cols-[minmax(0,3.1fr)_minmax(0,1fr)] md:grid-rows-3">
        <div className={`relative col-span-3 md:col-span-1 md:row-span-3 ${person}`}>
          <span className="flex size-[92px] items-center justify-center rounded-full bg-[#cfe6f8] text-[42px] leading-none shadow-[0_0_0_7px_#fff,0_0_0_10px_var(--color-leaf)] md:size-28 md:text-[50px]">
            M
          </span>
          <span className="absolute bottom-[13px] left-4 text-base leading-tight">Maya</span>
        </div>
        <div className={person}>
          <span className={initial}>L</span>
        </div>
        <div className={person}>
          <span className={initial}>J</span>
        </div>
        <div className="flex scale-[1.06] -rotate-3 items-center justify-center rounded-[14px] bg-cobalt shadow-[0_0_0_3px_var(--color-leaf),0_14px_26px_-8px_rgba(4,24,42,.45)]">
          <Bolt className="h-[25px] w-7" />
        </div>
      </div>
      <div className="mt-3 flex justify-center gap-2">
        <span className={`${control} w-10 bg-white`}>
          <MicrophoneIcon />
        </span>
        <span className={`${control} w-10 bg-white`}>
          <CallCameraIcon />
        </span>
        <span className={`${control} w-14 bg-[#ea4335] text-white`}>
          <HangUpIcon />
        </span>
      </div>
    </div>
  );
}

function ChatDrawing() {
  return (
    <div
      role="img"
      aria-label="Someone asks what Maya wanted. Screenbolt answers: a clearer button, and links to that moment in the call."
      className={`absolute inset-x-5 top-[136px] flex flex-col gap-3 md:top-32 ${GLASS}`}
    >
      <p className="self-end rounded-[20px_20px_5px_20px] bg-cobalt px-4.5 py-[13px] text-[17px] leading-[1.3] text-white">What did Maya want?</p>
      <div className="rounded-[20px_20px_20px_5px] bg-white p-4.5">
        <p className="flex items-center gap-3 text-lg leading-[1.3]">
          <span className="flex size-9.5 shrink-0 items-center justify-center rounded-full bg-cobalt">
            <Bolt className="h-[17px] w-5" />
          </span>
          A clearer button.
        </p>
        <span className="mt-4 inline-flex items-center gap-[7px] rounded-full bg-leaf px-[15px] py-[9px] leading-tight">
          <PlayIcon className="size-[13px]" />
          Hear it at 10:24
        </span>
      </div>
    </div>
  );
}
