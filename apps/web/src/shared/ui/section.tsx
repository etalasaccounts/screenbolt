import type { ReactNode } from 'react'

/** One subject on a settings page. */
export function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="mt-11">
      <h2 className="ml-1 font-serif text-[30px] leading-[1.15] tracking-[-.025em]">{title}</h2>
      <p className="text-ash mt-1 mb-4 ml-1 text-base leading-[1.4]">{text}</p>
      {children}
    </section>
  )
}

/** One line of a list on a settings page. `children` is what stands at its end. */
export function Row({
  media,
  title,
  text,
  children,
}: {
  media: ReactNode
  title: string
  text?: string
  children?: ReactNode
}) {
  return (
    <li className="bg-fog flex min-h-[72px] flex-wrap items-center gap-x-3.5 gap-y-2.5 rounded-3xl py-3 pr-3.5 pl-4">
      {media}
      <div className="min-w-0 flex-[1_1_160px] text-[17px] leading-[1.3] [overflow-wrap:anywhere]">
        {title}
        {text && <span className="text-ash mt-0.5 block text-sm leading-[1.4]">{text}</span>}
      </div>
      {children}
    </li>
  )
}

/** The white square with an icon or a logo at the start of a `Row`. */
export function RowIcon({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="flex size-[46px] flex-none items-center justify-center rounded-[14px] bg-white">
      {children}
    </span>
  )
}
