import { Link } from '@tanstack/react-router'
import { useRef } from 'react'
import { Logo } from '#/shared/ui/logo.tsx'
import { Glass } from './drawings/glass.tsx'
import { MenuIcon } from './icons.tsx'
import { LINK_GROUPS } from './links.ts'

const LINK = 'pressable h-11 items-center rounded-full px-[13px] whitespace-nowrap hover:opacity-85'

export function LandingHeader() {
  const menu = useRef<HTMLElement>(null)
  const [product] = LINK_GROUPS

  return (
    <header className="absolute inset-x-0 top-[22px] z-10 flex justify-center px-4">
      <Glass
        look="frosted"
        bezelPx={18}
        className="flex h-14 w-full items-center justify-between rounded-full pr-1.5 pl-5 md:w-auto"
      >
        <a href="#top" className="mr-4.5">
          <Logo alt="Screenbolt" className="h-5 w-auto brightness-0" />
        </a>
        <nav aria-label="Main" className="hidden md:flex">
          {product.links.map(({ label, href }) => (
            <a key={href} href={href} className={`flex ${LINK}`}>
              {label}
            </a>
          ))}
          <Link to="/login" className={`flex ${LINK}`}>
            Log in
          </Link>
        </nav>
        <button
          type="button"
          aria-label="Open menu"
          popoverTarget="landing-menu"
          className="pressable bg-ink ml-0.5 flex size-11 items-center justify-center rounded-full text-white [--press:.93] hover:opacity-85"
        >
          <MenuIcon />
        </button>
      </Glass>

      {/* A popover closes on Escape and on a click outside without any code. */}
      {/** biome-ignore lint/a11y/useKeyWithClickEvents: Pressing Enter on a link also clicks it. */}
      <nav
        ref={menu}
        id="landing-menu"
        popover="auto"
        aria-label="Menu"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) menu.current?.hidePopover()
        }}
        className="pop-up text-ink absolute inset-x-4 top-[86px] bottom-auto mx-auto w-auto rounded-[28px] bg-white p-6 text-[15px] shadow-[0_22px_50px_-18px_rgba(6,40,70,.4)] md:w-[684px]"
      >
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
          {LINK_GROUPS.map((group) => (
            <div key={group.title} className="first:row-span-2 md:first:row-span-1">
              <p className="text-ash mb-1.5 text-sm">{group.title}</p>
              {group.links.map(({ label, href }) => (
                <a
                  key={label}
                  href={href}
                  className="pressable flex min-h-11 items-center rounded-sm text-lg hover:opacity-85"
                >
                  {label}
                </a>
              ))}
            </div>
          ))}
        </div>
      </nav>
    </header>
  )
}
