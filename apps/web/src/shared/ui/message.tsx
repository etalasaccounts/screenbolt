import type { ReactNode } from 'react'

interface MessageProps {
  /** The address of a drawing in ./art. */
  art: string
  /** Put the words to stress in <em>. */
  title: ReactNode
  text: ReactNode
  /** What the visitor can do next. */
  children?: ReactNode
}

/** A drawing, a few words and the next step, for a page with nothing else to show. */
export function Message({ art, title, text, children }: MessageProps) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <img src={art} alt="" width={160} height={136} className="h-auto w-[150px] md:w-[160px]" />
      <h1 className="serif-title mt-7 text-[44px] [overflow-wrap:anywhere] md:text-[56px]">{title}</h1>
      <p className="text-ash mt-3.5 mb-[26px] max-w-[36ch] text-[17px] leading-[1.45] md:text-lg">{text}</p>
      <div className="flex max-w-full flex-wrap justify-center gap-2">{children}</div>
    </div>
  )
}
