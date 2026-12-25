import githubLogo from '#/shared/ui/art/github.svg'
import linearLogo from '#/shared/ui/art/linear.svg'
import { DoneIcon, MailIcon, PlusIcon } from '../icons.tsx'
import { Glass } from './glass.tsx'
import { Bolt, Drawing, JonasAvatar, Marker, MayaAvatar } from './pieces.tsx'
import './feedback.css'

const REQUEST = 'Can we use a clearer word?'

export function PointDrawing() {
  return (
    <Drawing label={`A client draws a dashed square around the Continue button and writes: ${REQUEST}`}>
      <div className="point-scene absolute top-[124px] left-1/2 h-[330px] max-[359px]:scale-80 md:top-[116px]">
        <span className="bg-cobalt absolute inset-x-5 top-6 flex h-[calc(var(--box-height)-48px)] items-center justify-center rounded-full text-[54px] leading-none tracking-[-0.045em] text-white md:inset-x-7 md:top-7 md:h-[calc(var(--box-height)-56px)] md:text-[92px]">
          Continue
        </span>
        <span className="point-box border-ink bg-cobalt/7 absolute top-0 left-0 rounded-[10px] border-3 border-dashed" />
        <span className="point-marker absolute -top-[46px] -left-2.5">
          <Marker>1</Marker>
        </span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="point-cursor absolute size-[58px]">
          <path
            d="M5 3l14 7.2-6 1.9-2.6 6z"
            className="fill-ink stroke-white"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
        <Glass
          look="frosted"
          bezelPx={12}
          className="point-message absolute -left-2.5 flex h-[62px] items-center gap-2.5 rounded-full pr-4.5 pl-2 text-lg tracking-[-0.015em] whitespace-nowrap md:left-0 md:h-[70px] md:gap-3.5 md:pr-7 md:pl-3 md:text-2xl"
        >
          <MayaAvatar />
          <span className="point-text">{REQUEST}</span>
        </Glass>
      </div>
    </Drawing>
  )
}

const DESTINATIONS = [
  {
    id: 'email',
    line: 'M200 300C200 220 62 270 52 201',
    tile: 'left-[2px] top-[100px]',
    delay: '[animation-delay:-6s]',
    icon: <MailIcon className="size-[50px]" />,
  },
  {
    id: 'github',
    line: 'M200 300C200 210 142 190 138 101',
    tile: 'left-[88px] top-0',
    delay: '[animation-delay:-4.5s]',
    icon: <img src={githubLogo} alt="" width={48} height={47} />,
  },
  {
    id: 'linear',
    line: 'M200 300C200 210 258 190 262 101',
    tile: 'left-[212px] top-0',
    delay: '[animation-delay:-3s]',
    icon: <img src={linearLogo} alt="" width={48} height={48} />,
  },
  {
    id: 'other',
    line: 'M200 300C200 220 338 270 348 201',
    tile: 'left-[298px] top-[100px]',
    delay: '[animation-delay:-1.5s]',
    icon: <PlusIcon className="size-[46px]" />,
  },
]

export function SendDrawing() {
  return (
    <Drawing label="Screenbolt sends feedback to email, GitHub, Linear or any other tool">
      <div className="absolute top-28 left-1/2 h-[350px] w-[400px] origin-top -translate-x-1/2 scale-69 text-white max-[359px]:scale-60 md:top-[98px] md:scale-100 lg:max-xl:scale-85">
        <svg aria-hidden="true" viewBox="0 0 400 350" fill="none" stroke="#fff" className="absolute inset-0 size-full">
          {DESTINATIONS.map(({ id, line, delay }) => (
            <g key={id}>
              <path d={line} strokeOpacity=".55" strokeWidth="2.5" />
              <path
                d={line}
                pathLength="100"
                strokeWidth="5.5"
                strokeLinecap="round"
                className={`send-light ${delay}`}
              />
            </g>
          ))}
        </svg>
        {DESTINATIONS.map(({ id, tile, delay, icon }) => (
          <Glass
            key={id}
            look="clear"
            bezelPx={22}
            className={`send-tile absolute flex size-[100px] items-center justify-center rounded-[30px] ${tile} ${delay}`}
          >
            {icon}
          </Glass>
        ))}
        <span className="bg-cobalt absolute top-[250px] left-[152px] flex size-24 items-center justify-center rounded-[30px] shadow-[0_18px_36px_-14px_rgba(4,24,42,.6)]">
          <Bolt className="h-[46px] w-[52px]" />
        </span>
      </div>
    </Drawing>
  )
}

const ROUTE = 'M44 44H216A54 54 0 0 1 216 152H104A54 54 0 0 0 104 260H276'
const STOPS = [
  { name: 'New', dot: 'left-[31px] top-[31px]', text: 'left-6 top-[84px]' },
  { name: 'Doing', dot: 'left-[147px] top-[139px]', text: 'left-[196px] top-[184px]' },
  { name: 'Done', dot: 'left-[263px] top-[247px]', text: 'left-[248px] top-[298px]' },
]

export function PickUpDrawing() {
  return (
    <Drawing label="Comment 1 moves along a line from New to Doing to Done. Jonas picks it up.">
      <div className="absolute top-26 left-1/2 h-[304px] w-[320px] origin-top -translate-x-1/2 max-[359px]:scale-72 md:top-[84px] md:scale-116">
        <svg
          aria-hidden="true"
          viewBox="0 0 320 304"
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className="absolute inset-0"
        >
          <path d={ROUTE} className="stroke-white/28" />
          <path d={ROUTE} pathLength="100" className="route-line stroke-leaf" />
        </svg>
        {STOPS.map(({ name, dot, text }) => (
          <span key={name}>
            <span className={`bg-cobalt absolute size-[26px] rounded-full border-6 border-white ${dot}`} />
            <span className={`absolute font-serif text-[32px] leading-none tracking-[-0.025em] text-white ${text}`}>
              {name}
            </span>
          </span>
        ))}
        <span className="route-person ring-cobalt absolute top-[126px] left-[84px] rounded-full ring-4">
          <JonasAvatar className="size-13" />
        </span>
        <span className="route-comment bg-leaf ring-cobalt absolute top-0 left-0 size-15 rounded-full text-[26px] ring-5">
          <span className="route-number absolute inset-0 flex items-center justify-center">1</span>
          <span className="route-check absolute inset-0 flex items-center justify-center">
            <DoneIcon className="size-6.5" />
          </span>
        </span>
      </div>
    </Drawing>
  )
}

export function DoneDrawing() {
  const layer = 'absolute inset-0 flex items-center justify-center'
  const message =
    'absolute flex h-[58px] items-center gap-[9px] rounded-full pr-4.5 pl-1.5 text-[16.5px] leading-tight tracking-[-0.015em] whitespace-nowrap md:h-[66px] md:gap-[13px] md:pr-6.5 md:pl-2.5 md:text-[22px]'
  return (
    <Drawing
      label={`The button now says Book a trip. The client asked: ${REQUEST} The team replies: Good call, just changed it`}
    >
      <div className="absolute inset-x-[22px] top-[118px] bottom-0 mx-auto max-w-[494px] max-[359px]:inset-x-[-12px] max-[359px]:origin-top max-[359px]:scale-78 md:top-28">
        <div className="bg-cobalt relative h-28 rounded-full text-[52px] leading-none tracking-[-0.045em] whitespace-nowrap text-white md:h-[150px] md:text-[80px]">
          <span className={`done-old ${layer}`}>Continue</span>
          <span className={`done-new ${layer}`}>Book a trip</span>
        </div>
        <span className="absolute -top-8 -left-2.5 md:-top-7.5 md:-left-4.5">
          <Marker>
            <span className={`done-number ${layer}`}>1</span>
            <span className={`done-check ${layer}`}>
              <DoneIcon className="size-8" />
            </span>
          </Marker>
        </span>
        <Glass look="frosted" bezelPx={12} className={`top-[142px] left-0 md:top-[182px] ${message}`}>
          <MayaAvatar />
          {REQUEST}
        </Glass>
        <div
          className={`done-reply top-[212px] right-0 bg-white shadow-[0_18px_36px_-18px_rgba(4,24,42,.55)] md:top-[264px] ${message}`}
        >
          <JonasAvatar className="size-[46px]" />
          Good call, just changed it
        </div>
      </div>
    </Drawing>
  )
}
