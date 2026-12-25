import type { ReactNode } from 'react'
import { Logo } from '#/shared/ui/logo.tsx'
import { Picture } from '#/shared/ui/picture.tsx'
import manPhoto from '../images/man.jpg?w=60;120;180&format=avif;webp&as=picture'
import './pieces.css'

/** Pieces that several drawings of the product repeat. */

type DrawingProps = { label: string; className?: string; children: ReactNode }

/** Fills a card with a drawing of the product. The animations stop while the card is off screen. */
export function Drawing({ label, className = '', children }: DrawingProps) {
  return (
    <div role="img" aria-label={label} className={`drawing absolute inset-0 ${className}`}>
      {children}
    </div>
  )
}

/** The bolt of the white logo. `className` sets the height of the logo and the width of the bolt. */
export function Bolt({ className }: { className: string }) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <Logo alt="" className="h-full w-auto max-w-none" />
    </span>
  )
}

/** The marker of a comment, with its corner on the spot that the comment is about. */
export function Marker({ children }: { children?: ReactNode }) {
  return (
    <span className="bg-leaf relative flex size-16 items-center justify-center rounded-[50%_50%_50%_8px] text-[32px] leading-none">
      {children}
    </span>
  )
}

export function MayaAvatar() {
  return (
    <span className="flex size-[46px] shrink-0 items-center justify-center rounded-full bg-[#cfe6f8] text-[19px] leading-none">
      M
    </span>
  )
}

export function JonasAvatar({ className }: { className: string }) {
  return <Picture source={manPhoto} alt="" sizes="60px" className={`shrink-0 rounded-full object-cover ${className}`} />
}
