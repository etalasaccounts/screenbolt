import hill from '#/shared/ui/images/hill.jpg?w=200;400&format=avif;webp&as=picture'
import sea from '#/shared/ui/images/sea.jpg?w=200;400&format=avif;webp&as=picture'
import womanPhoto from '#/shared/ui/images/woman.webp?w=280;560&format=avif;webp&as=picture'
import { Picture } from '#/shared/ui/picture.tsx'
import { ScissorsIcon } from '../icons.tsx'
import daisy from '../images/daisy.webp?w=132;264&format=avif;webp&as=picture'
import paperPlanes from '../images/paper-plan.webp?w=132;264&format=avif;webp&as=picture'
import sky from '../images/sky.webp?w=132;264&format=avif;webp&as=picture'
import { Glass } from './glass.tsx'
import { Drawing } from './pieces.tsx'
import './record.css'

const FRAMES = [
  { id: 'daisies-top', photo: daisy, position: 'object-[50%_20%]' },
  { id: 'daisies-middle', photo: daisy, position: 'object-[50%_55%]' },
  { id: 'daisies-bottom', photo: daisy, position: 'object-[50%_92%]' },
  { id: 'sea', photo: sea, position: 'object-[50%_60%]' },
  { id: 'sky', photo: sky, position: 'object-[30%_40%]' },
  { id: 'hill', photo: hill, position: 'object-[40%_60%]' },
  { id: 'planes-top', photo: paperPlanes, position: 'object-[50%_30%]' },
  { id: 'planes-bottom', photo: paperPlanes, position: 'object-[50%_60%]' },
]

export function RecordingDrawing() {
  return (
    <Drawing label="A screen being recorded, with the person talking in a round camera bubble">
      <div className="absolute top-20 left-1/2 w-[500px] max-w-[calc(100%-48px)] -translate-x-1/2 rounded-[22px] bg-white/50 p-3 md:top-[84px]">
        <div className="flex h-[22px] gap-1.5 px-1.5 pt-1">
          <span className="size-[9px] rounded-full bg-white" />
          <span className="size-[9px] rounded-full bg-white" />
          <span className="size-[9px] rounded-full bg-white" />
        </div>
        <div className="flex h-64 flex-col items-center rounded-[14px] bg-white pt-[100px] md:h-[246px] md:pt-[78px]">
          <span className="h-3 w-[46%] rounded-full bg-[#dde3e7]" />
          <span className="mt-[9px] h-3 w-[30%] rounded-full bg-[#dde3e7]" />
        </div>
        <span className="absolute -bottom-7.5 -left-2.5 size-[104px] overflow-hidden rounded-full bg-[#bfe0f7] shadow-[0_0_0_5px_#fff,0_18px_36px_-10px_rgba(4,24,42,.4)] md:-bottom-6.5 md:-left-6.5 md:size-[138px]">
          <Picture
            source={womanPhoto}
            alt=""
            sizes="262px"
            className="absolute top-[-6%] left-[-62%] w-[190%] max-w-none"
          />
        </span>
        <div className="absolute right-1 -bottom-7 flex h-14 items-center gap-3.5 rounded-full bg-white pr-[9px] pl-[22px] text-lg shadow-[0_22px_50px_-18px_rgba(6,40,70,.4)] md:right-auto md:left-1/2 md:-translate-x-1/2">
          <span className="size-[9px] rounded-full bg-[#ff3b30]" />
          <span className="tabular-nums">0:42</span>
          <span className="bg-cobalt flex h-9.5 items-center rounded-full px-4.5 text-[15px] text-white">Stop</span>
        </div>
      </div>
    </Drawing>
  )
}

export function FreeVideosDrawing({ count }: { count: number }) {
  return (
    <div aria-hidden="true" className="drawing grid grid-cols-5 gap-3.5 md:max-w-[220px] md:grid-cols-9 md:gap-[6px]">
      {Array.from({ length: count }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: This list never changes order.
        <span key={index} className="free-video bg-cobalt relative aspect-square overflow-hidden rounded-full" />
      ))}
    </div>
  )
}

export function FilmStripDrawing() {
  const handle =
    'trim-handle absolute top-1/2 -mt-[46px] flex h-[92px] w-6 items-center justify-center rounded-full bg-cobalt'
  return (
    <Drawing label="A strip of film with one part picked out by two handles">
      <div className="bg-ink absolute inset-x-[-60px] top-32 h-[198px] -rotate-7 overflow-hidden md:top-28">
        {/* The strip holds every frame twice, so it can start again unseen. */}
        <div className="film-strip w-max">
          <span className="film-holes" />
          <div className="flex">
            {['first', 'second'].map((copy) =>
              FRAMES.map((frame) => (
                <Picture
                  key={`${copy}-${frame.id}`}
                  source={frame.photo}
                  alt=""
                  sizes="200px"
                  className={`mr-3 size-[132px] max-w-none shrink-0 rounded-[9px] object-cover ${frame.position}`}
                />
              )),
            )}
          </div>
          <span className="film-holes" />
        </div>
      </div>
      <Glass
        look="clear"
        bezelPx={14}
        className="absolute top-[109px] left-1/2 -ml-[105px] h-[236px] w-[210px] rounded-[26px] md:top-[93px] md:-ml-[118px] md:w-[236px]"
      >
        <span className={`${handle} -left-3`}>
          <span className="h-[30px] w-[3px] rounded-full bg-white" />
        </span>
        <span className={`${handle} -right-3 [--slide:-9px]`}>
          <span className="h-[30px] w-[3px] rounded-full bg-white" />
        </span>
      </Glass>
      <p className="absolute bottom-7.5 left-1/2 flex h-[46px] -translate-x-1/2 items-center gap-[9px] rounded-full bg-white pr-5 pl-4 text-[17px] whitespace-nowrap shadow-[0_18px_38px_-18px_rgba(4,24,42,.5)]">
        <ScissorsIcon className="size-4.5" />
        Keep 0:20
      </p>
    </Drawing>
  )
}
