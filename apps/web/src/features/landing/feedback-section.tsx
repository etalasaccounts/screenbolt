import type { ReactNode } from "react";
import feedbackArt from "./art/website-feedback.svg";
import safariLogo from "./art/safari.png";
import { CardDeck, type DeckCard } from "./card-deck";
import { Bolt, BrowserBar, GLASS, LIFTED, ManAvatar, MarkedButton, TitleLines, WomanAvatar } from "./drawings";
import { DoneIcon, LinkIcon, MessageIcon, ScreenIcon } from "./icons";
import greenWall from "./images/green-wall.webp?w=567&format=avif;webp&as=picture";
import lake from "./images/lake.jpg?w=800;1400&format=avif;webp&as=picture";
import meadow from "./images/meadow.jpg?w=800;1400&format=avif;webp&as=picture";
import sky from "./images/sky.webp?w=627&format=avif;webp&as=picture";
import { PHOTO_CARD, PhotoCard, SectionIntro, Shards } from "./parts";

/** The photos cover 500 px in height, so even a narrow card draws them 700 px wide. */
const PHOTO_SIZES = "(max-width: 1023px) 100vw, 700px";

const CARDS: DeckCard[] = [
  {
    id: "point",
    className: `${PHOTO_CARD} h-[500px] [--rest:5.5deg] [--tilt:1.8deg] [--x:-7px] [--y:6px] lg:col-span-7`,
    content: (
      <PhotoCard photo={meadow} sizes={PHOTO_SIZES} photoClassName="object-[50%_60%]" badge="1" title="Point">
        <WebsiteDrawing
          label="A client clicks a button on a website and asks: Continue to where?"
          button={
            <MarkedButton label="Continue" marker="1">
              <Cursor />
            </MarkedButton>
          }
          tabClassName="shadow-[0_0_0_5px_var(--color-leaf),0_10px_22px_rgba(4,24,42,.4)]"
          message={
            <>
              <WomanAvatar sizes="76px" className="relative size-10 shrink-0 ring-3 ring-white" />
              Continue to where?
            </>
          }
          messageClassName="bg-white"
        />
      </PhotoCard>
    ),
  },
  {
    id: "capture",
    className: `${PHOTO_CARD} h-[500px] [--rest:-6deg] [--tilt:-2.2deg] [--x:-6px] [--y:3px] lg:col-span-5`,
    content: (
      <PhotoCard photo={lake} sizes={PHOTO_SIZES} photoClassName="object-[50%_60%]" badge="2" title="Capture">
        <CaptureDrawing />
      </PhotoCard>
    ),
  },
  {
    id: "pick-up",
    className: `${PHOTO_CARD} h-[500px] [--rest:7.5deg] [--tilt:1.4deg] [--x:6px] [--y:12px] lg:col-span-5`,
    content: (
      <PhotoCard photo={sky} sizes={PHOTO_SIZES} photoClassName="" badge="3" title="Pick up">
        <BoardDrawing />
      </PhotoCard>
    ),
  },
  {
    id: "done",
    className: `${PHOTO_CARD} h-[500px] [--rest:-4deg] [--tilt:-1.8deg] [--x:-10px] [--y:14px] lg:col-span-7`,
    content: (
      <PhotoCard photo={greenWall} sizes={PHOTO_SIZES} photoClassName="" badge="4" title="Done">
        <WebsiteDrawing
          label="The button on the website now says: Book a trip. The team answers: All fixed."
          button={<MarkedButton label="Book a trip" marker={<DoneIcon />} />}
          tabClassName="shadow-[0_0_0_2px_rgba(255,255,255,.9),0_10px_22px_rgba(4,24,42,.4)]"
          message={
            <>
              <ManAvatar className="size-10 ring-3 ring-white" />
              All fixed
            </>
          }
          messageClassName="bg-leaf"
        />
      </PhotoCard>
    ),
  },
];

export function FeedbackSection() {
  return (
    <section id="website-feedback" className="px-3.5">
      <div className="relative overflow-hidden rounded-4xl bg-fog px-4 py-14 md:px-10 md:py-18">
        <Shards className="w-[52%]" />
        <div className="relative mx-auto max-w-[1200px]">
          <SectionIntro
            art={feedbackArt}
            label="Website feedback"
            labelClassName="bg-white"
            lead="They point at it."
            emphasis="You get all of it."
            text="Clients comment right on the page. You see exactly what they mean."
          />
          <CardDeck label="Website feedback" cards={CARDS} className="mt-13" buttonClassName="bg-white" />
        </div>
      </div>
    </section>
  );
}

type WebsiteDrawingProps = {
  label: string;
  button: ReactNode;
  tabClassName: string;
  message: ReactNode;
  messageClassName: string;
};

function WebsiteDrawing({ label, button, tabClassName, message, messageClassName }: WebsiteDrawingProps) {
  return (
    <div role="img" aria-label={label} className="absolute top-[88px] left-1/2 w-[500px] max-w-[calc(100%-48px)] -translate-x-1/2">
      <div className={`relative ${GLASS}`}>
        <BrowserBar address="staging.yoursite.com" />
        <div className="flex h-[264px] flex-col items-center rounded-[14px] bg-white pt-[50px] md:h-[246px] md:pt-[42px]">
          <TitleLines />
          <div className="mt-[42px]">{button}</div>
        </div>
        {/* The clip keeps the glow of the tab off the edge of the window. */}
        <span
          className={`absolute top-[76px] right-0 flex h-[50px] w-[42px] items-center justify-center rounded-l-2xl bg-cobalt [clip-path:inset(-40px_0_-40px_-40px)] md:top-[92px] md:h-14 md:w-12 ${tabClassName}`}
        >
          <Bolt className="h-[22px] w-[25px]" />
        </span>
      </div>
      <div className={`absolute top-[282px] left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full py-2.5 pr-[22px] pl-2.5 text-lg leading-tight whitespace-nowrap md:top-[268px] ${LIFTED} ${messageClassName}`}>
        {message}
      </div>
    </div>
  );
}

function Cursor() {
  return (
    <svg viewBox="0 0 24 24" className="absolute -right-6 -bottom-6 size-[34px] drop-shadow-[0_3px_5px_rgba(0,0,0,.35)]">
      <path d="M5 3l14 7.2-6 1.9-2.6 6z" className="fill-ink stroke-white" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function CaptureDrawing() {
  const corner = "absolute size-[26px] border-cobalt";
  const detail = "flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-white px-2 py-3 leading-tight whitespace-nowrap";
  return (
    <div
      role="img"
      aria-label="A screenshot of the comment, saved with the page, the browser and the screen width"
      className={`absolute top-[98px] left-1/2 w-[372px] max-w-[calc(100%-40px)] -translate-x-1/2 ${GLASS}`}
    >
      <div className={`relative flex h-[248px] scale-[1.03] -rotate-3 flex-col items-center rounded-2xl bg-white pt-[58px] md:h-[210px] md:pt-[42px] ${LIFTED}`}>
        <span className={`${corner} top-3.5 left-3.5 border-t-3 border-l-3`} />
        <span className={`${corner} top-3.5 right-3.5 border-t-3 border-r-3`} />
        <span className={`${corner} bottom-3.5 left-3.5 border-b-3 border-l-3`} />
        <span className={`${corner} right-3.5 bottom-3.5 border-r-3 border-b-3`} />
        <span className="mb-10 h-3 w-[46%] shrink-0 rounded-full bg-[#dde3e7]" />
        <MarkedButton label="Continue" marker="1" />
      </div>
      <div className="mt-5 flex gap-2">
        <span className={detail}>
          <LinkIcon className="size-4.5 text-cobalt" />
          Page
        </span>
        <span className={detail}>
          <img src={safariLogo} alt="" width={18} height={18} loading="lazy" />
          Safari
        </span>
        <span className={detail}>
          <ScreenIcon className="size-4.5 text-cobalt" />
          1440
        </span>
      </div>
    </div>
  );
}

function BoardDrawing() {
  return (
    <div
      role="img"
      aria-label="A board with the columns New, Doing and Done. The comment is now a task: Rename the button."
      className="absolute inset-x-2.5 top-[104px] flex gap-1.5 md:inset-x-[22px] md:gap-2.5"
    >
      <Column title="New">
        <Task color="bg-leaf" />
        <Task color="bg-[#ffc94d]" />
      </Column>
      <Column title="Doing">
        <div className={`-mx-1 my-1.5 scale-[1.08] -rotate-4 rounded-[14px] bg-white p-3.5 ${LIFTED}`}>
          <span className="block h-1.5 w-[34px] rounded-full bg-cobalt" />
          <span className="mt-2.5 mb-3 block text-base leading-tight">Rename the button</span>
          <span className="flex items-center justify-between">
            <ManAvatar className="size-8" />
            <MessageIcon className="size-4.5 text-cobalt" />
          </span>
        </div>
        <Task color="bg-leaf" />
      </Column>
      <Column title="Done">
        <Task color="bg-cobalt" />
        <Task color="bg-leaf" />
        <Task color="bg-[#ffc94d]" />
      </Column>
    </div>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-[20px] bg-white/50 px-2.5 py-3.5">
      <span className="px-1">{title}</span>
      {children}
    </div>
  );
}

function Task({ color }: { color: string }) {
  return (
    <div className="rounded-[14px] bg-white p-3.5">
      <span className={`block h-1.5 w-[34px] rounded-full ${color}`} />
      <span className="mt-3 block h-[7px] w-[88%] rounded-full bg-[#dde3e7]" />
      <span className="mt-[7px] block h-[7px] w-[56%] rounded-full bg-[#dde3e7]" />
    </div>
  );
}
