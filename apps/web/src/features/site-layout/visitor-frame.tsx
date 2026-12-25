import type { ReactNode } from 'react'

import { AppToaster } from '#/shared/ui/app-toaster.tsx'
import { buttonStyle } from '#/shared/ui/button.tsx'
import { Logo } from '#/shared/ui/logo.tsx'

/** Around a page that someone opened from a link, without an account. */
export function VisitorFrame({ children }: { children: ReactNode }) {
  return (
    <div className="bg-fog text-ink flex min-h-dvh flex-col">
      <header className="flex items-center justify-between py-4 pr-3 pl-5 md:px-9 md:py-5">
        <a href="/" className="flex">
          <Logo alt="Screenbolt" className="h-5 w-auto brightness-0" />
        </a>
        <div className="flex gap-1.5">
          <a href="/login" className={buttonStyle({ tone: 'plain', className: 'hover:bg-mist' })}>
            Log in
          </a>
          <a href="/signup" className={buttonStyle({ tone: 'cobalt' })}>
            Start free
          </a>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-3.5 pb-14 md:px-9 md:pt-3">{children}</main>
      <AppToaster />
    </div>
  )
}
