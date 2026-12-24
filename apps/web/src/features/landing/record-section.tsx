import type { ReactNode } from "react";
import recordArt from "./art/record.svg";
import { CardDeck, type DeckCard } from "./card-deck";
import { BrowserBar, GLASS, LIFTED, TitleLines, WomanAvatar } from "./drawings";
import { CameraLensIcon, LinkIcon, LockIcon, ScissorsIcon } from "./icons";
import hill from "./images/hill.jpg?w=800;1400&format=avif;webp&as=picture";
import sea from "./images/sea.jpg?w=800;1400&format=avif;webp&as=picture";
import { CONTAINER, PHOTO_CARD, PhotoCard, SectionIntro } from "./parts";

const SMALL_CARD = "flex min-h-[200px] flex-col justify-between gap-[22px] rounded-[26px] p-[30px] md:p-6 lg:col-span-4";
const CHIP = "flex h-[42px] items-center rounded-full bg-white text-[15px] whitespace-nowrap max-md:text-base";

const FREE_VIDEOS = 15;
/** Eleven dots are filled, as if someone had recorded eleven videos. */
const USED_VIDEOS = 11;

const CARDS: DeckCard[] = [
  {
    id: "record",
    className: `${PHOTO_CARD} h-[440px] [--rest:-5deg] [--tilt:-1.6deg] [--x:-7px] [--y:6px] lg:col-span-7`,
    content: (
      <PhotoCard photo={sea} sizes="(max-width: 1023px) 100vw, 700px" photoClassName="object-[50%_60%]" badge={<CameraLensIcon className="size-[17px]" />} title="Record">
        <RecordingDrawing />
      </PhotoCard>
    ),
  },
  {
    id: "crop-and-trim",
    className: `${PHOTO_CARD} h-[440px] [--rest:6.5deg] [--tilt:2.2deg] [--x:9px] [--y:3px] lg:col-span-5`,
    content: (
      <PhotoCard photo={hill} sizes="(max-width: 1023px) 100vw, 620px" photoClassName="object-[50%_60%]" badge={<ScissorsIcon className="size-[17px]" />} title="Crop and trim">
        <CropDrawing />
      </PhotoCard>
    ),
  },
  {
    id: "link",
    className: `${SMALL_CARD} bg-linear-[200deg,#b9dcf7,#e3f1fc] [--rest:-8deg] [--tilt:-2.6deg] [--x:-4px] [--y:12px]`,
    content: (
      <>
        <div className="flex flex-wrap gap-1.5">
          <p className={`${CHIP} gap-2.5 px-4`}>
            <LinkIcon className="size-4.5 text-cobalt" />
            screenbolt.com/k3v9
          </p>
          <p className={`${CHIP} gap-2 pr-[15px] pl-[13px]`}>
            <LockIcon className="size-[17px] text-cobalt" />
            PIN
          </p>
        </div>
        <Fact value="1 link">
          is all a client
          <br />
          needs to watch
        </Fact>
      </>
    ),
  },
  {
    id: "quote",
    className: `${SMALL_CARD} bg-fog [--rest:3.5deg] [--tilt:1.2deg] [--x:12px] [--y:14px]`,
    content: (
      <>
        <p className="text-[34px] leading-[1.22] tracking-[-0.015em] md:text-xl md:leading-[1.35]">
          “A 20-second recording beats a paragraph of ‘it’s broken’.”
        </p>
        <div className="flex items-center gap-3 text-ash">
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cobalt text-sm text-white">
            DS
          </span>
          Dan Silva, Engineering Lead
        </div>
      </>
    ),
  },
  {
    id: "free-videos",
    className: `${SMALL_CARD} ring-1 ring-ink/10 ring-inset [--rest:-3deg] [--tilt:-0.8deg] [--x:-12px] [--y:-6px]`,
    content: (
      <>
        <div aria-hidden="true" className="grid max-w-[230px] grid-cols-5 gap-3 md:max-w-none md:grid-cols-[repeat(15,1fr)] md:gap-1">
          {Array.from({ length: FREE_VIDEOS }, (_, index) => (
            <span key={index} className={`aspect-square rounded-full ${index < USED_VIDEOS ? "bg-cobalt" : "bg-[#cfe6f8]"}`} />
          ))}
        </div>
        <Fact value={String(FREE_VIDEOS)}>
          videos on the
          <br />
          free plan
        </Fact>
      </>
    ),
  },
];

export function RecordSection() {
  return (
    <section id="record" className="max-md:overflow-x-clip">
      <div className={`${CONTAINER} py-20 md:pt-[104px] md:pb-24`}>
        <SectionIntro
          art={recordArt}
          label="Record"
          lead="Talk them through it."
          emphasis="Skip the long email."
          text="Your screen, your face and your voice, in one link they can open anywhere."
        />
        <CardDeck label="Record" cards={CARDS} className="mt-11" />
      </div>
    </section>
  );
}

function Fact({ value, children }: { value: string; children: ReactNode }) {
  return (
    <p className="flex items-center gap-3.5">
      <span className="font-serif text-[104px] leading-none tracking-[-0.025em] whitespace-nowrap md:text-[56px]">{value}</span>
      <span className="text-[17px] leading-[1.35] text-ash md:text-sm">{children}</span>
    </p>
  );
}

function RecordingDrawing() {
  return (
    <div
      role="img"
      aria-label="A screen being recorded, with the person talking in a round camera bubble"
      className={`absolute top-20 left-1/2 w-[500px] max-w-[calc(100%-48px)] -translate-x-1/2 md:top-[84px] ${GLASS}`}
    >
      <BrowserBar />
      <div className="flex h-64 flex-col items-center rounded-[14px] bg-white pt-[100px] md:h-[246px] md:pt-[78px]">
        <TitleLines />
      </div>
      <WomanAvatar
        sizes="262px"
        className="absolute -bottom-7.5 -left-2.5 size-[104px] shadow-[0_0_0_5px_#fff,0_18px_36px_-10px_rgba(4,24,42,.4)] md:-bottom-6.5 md:-left-6.5 md:size-[138px]"
      />
      <div className={`absolute right-1 -bottom-7 flex h-14 items-center gap-3.5 rounded-full bg-white pr-[9px] pl-[22px] text-lg md:right-auto md:left-1/2 md:-translate-x-1/2 ${LIFTED}`}>
        <span className="size-[9px] rounded-full bg-[#ff3b30]" />
        <span className="tabular-nums">0:42</span>
        <span className="flex h-9.5 items-center rounded-full bg-cobalt px-4.5 text-[15px] text-white">Stop</span>
      </div>
    </div>
  );
}

function CropDrawing() {
  const corner = "absolute size-6 border-cobalt";
  const handle = "absolute top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-white";
  return (
    <div
      role="img"
      aria-label="A recording being cropped, with trim handles on its timeline"
      className={`absolute top-20 left-1/2 w-[372px] max-w-[calc(100%-40px)] -translate-x-1/2 md:top-[92px] ${GLASS}`}
    >
      <div className="relative h-60 overflow-hidden rounded-[14px] bg-white/55 md:h-[218px]">
        <div className="absolute inset-[15%] flex flex-col items-center justify-center bg-white shadow-[0_0_0_2px_var(--color-cobalt)]">
          <span className="h-3 w-[52%] rounded-full bg-[#dde3e7]" />
          <span className="mt-[9px] h-3 w-[34%] rounded-full bg-[#dde3e7]" />
          <span className={`${corner} -top-[5px] -left-[5px] border-t-6 border-l-6`} />
          <span className={`${corner} -top-[5px] -right-[5px] border-t-6 border-r-6`} />
          <span className={`${corner} -bottom-[5px] -left-[5px] border-b-6 border-l-6`} />
          <span className={`${corner} -right-[5px] -bottom-[5px] border-r-6 border-b-6`} />
        </div>
      </div>
      <div className="relative mt-3 h-12">
        <div className="grid h-full grid-cols-7 gap-1 opacity-75">
          {Array.from({ length: 7 }, (_, index) => (
            <span key={index} className="rounded-lg bg-white" />
          ))}
        </div>
        <div className="absolute -inset-y-[3px] right-[28.5%] left-[14.5%] rounded-xl border-x-14 border-y-4 border-cobalt bg-white">
          <span className={`${handle} -left-[9px]`} />
          <span className={`${handle} -right-[9px]`} />
          <span className="absolute inset-x-3 top-1/2 h-[7px] -translate-y-1/2 rounded-full bg-leaf" />
        </div>
      </div>
    </div>
  );
}
