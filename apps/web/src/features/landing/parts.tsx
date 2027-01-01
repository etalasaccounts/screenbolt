import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Picture, type PictureSource } from '#/shared/ui/picture.tsx'
import { ArrowIcon } from './icons.tsx'

/** Small pieces that several sections of the landing page repeat. */

export const CONTAINER = 'mx-auto w-full max-w-[1248px] px-4 md:px-6'

type HeadingProps = {
  lead: string
  emphasis: string
  /** Where the emphasis starts on its own line. */
  breakLine?: 'always' | 'desktop' | 'never'
  className?: string
}

export function Heading({
  lead,
  emphasis,
  breakLine = 'always',
  className = 'text-[clamp(42px,4.31vw,62px)]',
}: HeadingProps) {
  const line = { always: 'block', desktop: 'md:block', never: '' }[breakLine]
  return (
    <h2 className={`font-serif leading-none tracking-[-0.025em] ${className}`}>
      <span className={line}>{lead}</span> <em className={line}>{emphasis}</em>
    </h2>
  )
}

type SectionIntroProps = {
  art: string
  label: string
  lead: string
  emphasis: string
  text: string
  isComingSoon?: boolean
  labelClassName?: string
}

/** Label, heading and one sentence above the cards of a feature. */
export function SectionIntro({
  art,
  label,
  lead,
  emphasis,
  text,
  isComingSoon = false,
  labelClassName = 'bg-fog',
}: SectionIntroProps) {
  return (
    <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
      <div>
        <p className={`inline-flex h-11 items-center gap-2 rounded-full pr-4.5 pl-2.5 leading-none ${labelClassName}`}>
          <img src={art} alt="" width={400} height={340} className="w-[42px]" />
          {label}
          {isComingSoon && <ComingSoon />}
        </p>
        <Heading lead={lead} emphasis={emphasis} className="mt-5 text-[clamp(42px,4.31vw,62px)]" />
      </div>
      <p className="text-ash max-w-[30ch] text-lg leading-[1.45] lg:justify-self-end lg:text-right">{text}</p>
    </div>
  )
}

export function ComingSoon() {
  return (
    <span className="bg-ember inline-block rounded-full px-2.5 py-1 text-[13px] leading-tight whitespace-nowrap text-white">
      Coming soon
    </span>
  )
}

/** A short claim with a round icon, above a heading. */
export function Tagline({
  icon,
  children,
  className = 'bg-fog',
}: {
  icon: ReactNode
  children: string
  className?: string
}) {
  return (
    <p className={`inline-flex items-center gap-[9px] rounded-full py-1 pr-4 pl-1 text-sm leading-[1.3] ${className}`}>
      <span className="bg-cobalt flex size-7 items-center justify-center rounded-full text-white">{icon}</span>
      {children}
    </p>
  )
}

export function StartFree() {
  return (
    <Link
      to="/signup"
      className="group pressable inline-flex items-center gap-1.5 rounded-full text-base leading-none whitespace-nowrap [--press:.97] hover:opacity-85"
    >
      <span className="bg-ink flex h-[50px] items-center rounded-full px-6 text-white">Start free</span>
      <span className="bg-cobalt flex size-[50px] items-center justify-center rounded-full text-white">
        <ArrowIcon className="transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
      </span>
    </Link>
  )
}

/** Three large shapes from the logo, as a pale background. */
export function Shards({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 900"
      preserveAspectRatio="xMaxYMid slice"
      className={`absolute top-0 right-0 hidden h-full fill-white md:block ${className}`}
    >
      <path opacity="0.6" d="M330 0H600V250H140Z" />
      <path opacity="0.42" d="M600 250V520H210L410 250Z" />
      <path opacity="0.54" d="M410 520H600V900H130Z" />
    </svg>
  )
}

type CardPhotoProps = { photo: PictureSource; sizes: string; className?: string }

/** The photo behind a card of the deck. */
export function CardPhoto({ photo, sizes, className = '' }: CardPhotoProps) {
  return (
    <Picture source={photo} alt="" sizes={sizes} className={`absolute inset-0 size-full object-cover ${className}`} />
  )
}

type CardTitleProps = { step?: number; color?: 'ink' | 'white'; children: string }

export function CardTitle({ step, color = 'ink', children }: CardTitleProps) {
  const [text, badge] = color === 'ink' ? ['text-ink', 'bg-ink text-white'] : ['text-white', 'bg-white text-ink']
  return (
    <h3
      className={`absolute top-5.5 left-6.5 z-10 flex items-center gap-3 font-serif text-[34px] leading-[1.1] tracking-[-0.025em] ${text}`}
    >
      {step && (
        <span
          className={`flex size-8.5 items-center justify-center rounded-full font-sans text-[17px] tracking-normal ${badge}`}
        >
          {step}
        </span>
      )}
      {children}
    </h3>
  )
}

/** Classes of a card that holds a title and a drawing. Wide screens show it as part of a grid. */
export const DRAWING_CARD = 'relative overflow-hidden rounded-[28px]'
