import type { ReactNode } from 'react'

/**
 * The title and the tools of a page in the app. They stay at the top while the page scrolls under them, except on a
 * phone, where they would cover too much of it.
 *
 * The z-index is above the page. An open menu stands above everything, whatever its z-index.
 */
export function PageHeader({ children }: { children: ReactNode }) {
  return (
    <header className="page-header flex flex-wrap items-center justify-between gap-x-5 gap-y-4 md:sticky md:top-0 md:z-20 md:-my-4 md:py-4">
      {/* White on a white page, so it shows only when something is under it. The header has no blur of its own,
          because everything `fixed` inside it would then be placed in the header instead of the window. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-8 top-0 -bottom-3 -z-10 bg-white/86 mask-x-from-[calc(100%-20px)] mask-b-from-[calc(100%-16px)] backdrop-blur-xl backdrop-saturate-200 max-md:hidden"
      />
      {children}
    </header>
  )
}
