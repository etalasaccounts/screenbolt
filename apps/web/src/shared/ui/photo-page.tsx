import type { ReactNode } from 'react'

import { Logo } from './logo.tsx'
import { Picture, type PictureSource } from './picture.tsx'

interface PhotoPageProps {
  photo: PictureSource
  /** Which part of the photo stays in view, and the page behind a photo with a clear background. */
  photoClassName: string
  /** Layers between the photo and the card, to keep the logo readable. */
  shade: ReactNode
  logoClassName?: string
  /** Stands across from the logo. */
  aside?: ReactNode
  /** Stands below the card. */
  footer?: ReactNode
  children: ReactNode
}

/** One card on a photo that fills the page: logging in, joining a workspace, connecting a browser. */
export function PhotoPage({ photo, photoClassName, shade, logoClassName, aside, footer, children }: PhotoPageProps) {
  return (
    <div className="text-ink relative flex min-h-dvh flex-col overflow-hidden bg-[#f5f5f2] text-[15px]">
      <Picture
        source={photo}
        alt=""
        sizes="max(100vw, 150vh)"
        priority
        className={`absolute inset-0 size-full object-cover ${photoClassName}`}
      />
      {shade}
      <header className="relative flex min-h-[92px] items-center justify-between px-7 py-6">
        <a href="/" className="flex">
          <Logo alt="Screenbolt" className={`h-[22px] w-auto ${logoClassName ?? ''}`} />
        </a>
        {aside}
      </header>
      <main className="relative flex flex-1 items-center justify-center px-3 pt-1 pb-10 md:px-4 md:pt-3 md:pb-14">
        <div className="w-full max-w-[470px] rounded-[36px] bg-white/50 p-2.5 md:rounded-[40px] md:p-3.5">
          <div className="rounded-[28px] bg-white px-[18px] pt-7 pb-[26px] md:px-[34px] md:pt-9 md:pb-[34px]">
            {children}
          </div>
        </div>
      </main>
      {footer}
    </div>
  )
}
