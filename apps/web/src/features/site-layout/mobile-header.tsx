import { Link } from '@tanstack/react-router'
import { type ReactNode, useEffect, useState } from 'react'

import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button } from '#/shared/ui/button.tsx'
import { ChevronRightIcon, CloseIcon, LogoutIcon, MenuIcon } from '#/shared/ui/icons.tsx'
import { Logo } from '#/shared/ui/logo.tsx'
import { navigation } from './navigation.ts'
import { PlanCard } from './plan-card.tsx'
import type { SidebarProps } from './sidebar.tsx'
import { WorkspaceSwitcher } from './workspace-switcher.tsx'

/** The bar at the top of a phone, with a menu that covers the page. `actions` stand before the menu button. */
export function MobileHeader({
  user,
  usage,
  newFeedback,
  onSignOut,
  actions,
  ...workspaces
}: SidebarProps & { actions: ReactNode }) {
  const [isOpen, setOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  return (
    <div className="md:hidden">
      <header className="sticky top-0 z-40 flex items-center justify-between bg-white py-2.5 pr-2.5 pl-5">
        <Link to="/d" onClick={() => setOpen(false)}>
          <Logo alt="Screenbolt" className="h-[19px] w-auto brightness-0" />
        </Link>
        <div className="flex gap-1.5">
          {!isOpen && actions}
          <Button
            size="icon"
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isOpen}
            onClick={() => setOpen(!isOpen)}
          >
            {isOpen ? <CloseIcon /> : <MenuIcon />}
          </Button>
        </div>
      </header>

      {isOpen && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-40 flex flex-col overflow-y-auto bg-white px-3 pt-3 pb-5 transition duration-200 starting:opacity-0 motion-safe:starting:-translate-y-2">
          <WorkspaceSwitcher
            {...workspaces}
            onSwitchWorkspace={async (workspace) => {
              await workspaces.onSwitchWorkspace(workspace)
              setOpen(false)
            }}
            onCreateWorkspace={async (name) => {
              await workspaces.onCreateWorkspace(name)
              setOpen(false)
            }}
          />
          <nav aria-label="Main" className="mt-3.5 flex flex-col gap-1">
            {navigation.map(({ label, to, icon: Icon, hasSubpages }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: !hasSubpages, includeSearch: false }}
                onClick={() => setOpen(false)}
                className="pressable hover:bg-fog flex h-[60px] items-center gap-4 rounded-full px-5 text-xl"
                activeProps={{ className: 'bg-fog' }}
              >
                <Icon width={23} height={23} className="text-cobalt" />
                {label}
                {to === '/d/feedback' && newFeedback > 0 && (
                  <span className="bg-leaf text-ink ml-auto min-w-6 rounded-full px-[7px] py-[3px] text-center text-[13px] leading-[18px]">
                    {newFeedback}
                    <span className="sr-only"> new</span>
                  </span>
                )}
              </Link>
            ))}
          </nav>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: The links inside work with a keyboard. This closes the menu after them. */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: The links inside work with a keyboard. This closes the menu after them. */}
          <div className="mt-auto pt-7" onClick={() => setOpen(false)}>
            <PlanCard usage={usage} className="bg-fog p-5 text-base" />
            <Link
              to="/d/settings"
              className="pressable hover:bg-fog mt-2 flex h-[60px] items-center gap-3 rounded-full px-2.5 text-base"
            >
              <Avatar name={user.name} image={user.image} className="size-[42px] text-base" />
              <span className="min-w-0 flex-1 truncate leading-[1.3]">
                {user.name}
                <span className="text-ash block text-sm">Your account</span>
              </span>
              <ChevronRightIcon />
            </Link>
            <button
              type="button"
              onClick={onSignOut}
              className="pressable hover:bg-fog flex h-[52px] w-full items-center gap-3 rounded-full px-5 text-base"
            >
              <LogoutIcon width={20} height={20} className="mr-2" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
