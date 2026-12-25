import type { ReactNode } from 'react'

import { Logo } from './logo.tsx'

interface MessagePageProps {
  art: string
  /** Put the words to stress in <em>. */
  title: ReactNode
  text: string
  children: ReactNode
}

/** A full page with a drawing, a few words and the next step, for when there is no other page to show. */
export function MessagePage({ art, title, text, children }: MessagePageProps) {
  return (
    <div className="text-ink flex min-h-dvh flex-col bg-white">
      <header className="px-7 py-[26px]">
        <a href="/" className="inline-flex">
          <Logo alt="Screenbolt" className="h-[22px] w-auto brightness-0" />
        </a>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-5 pb-[110px] text-center">
        <img src={art} alt="" width={168} height={143} className="w-[168px]" />
        <h1 className="serif-title mt-[30px] text-[48px] md:text-[64px]">{title}</h1>
        <p className="text-ash mt-3.5 mb-7 max-w-[36ch] text-lg leading-[1.45]">{text}</p>
        <div className="flex flex-wrap justify-center gap-2">{children}</div>
      </main>
    </div>
  )
}
