import { Link } from '@tanstack/react-router'

import { Logo } from '#/shared/ui/logo.tsx'
import { AccountMenu } from './account-menu.tsx'
import { navigation } from './navigation.ts'
import { PlanCard, type PlanUsage } from './plan-card.tsx'
import { WorkspaceSwitcher, type WorkspaceSwitcherProps } from './workspace-switcher.tsx'

export interface SidebarProps extends WorkspaceSwitcherProps {
  user: { name: string; image: string | null }
  usage: PlanUsage
  /** Comments from clients that nobody has looked at. */
  newFeedback: number
  onSignOut: () => void
}

/**
 * The column on the left of the app. A phone gets `MobileHeader` instead.
 *
 * Only the middle scrolls on a low screen. Both menus stand outside it, because an element that scrolls also cuts
 * off a panel that is wider than itself. The z-index keeps those panels above the page.
 */
export function Sidebar({ user, usage, newFeedback, onSignOut, ...workspaces }: SidebarProps) {
  return (
    <aside className="sticky top-0 z-30 hidden h-dvh w-[248px] flex-none flex-col px-3.5 pt-[26px] pb-[18px] md:flex">
      <Link to="/d" className="flex px-4 pb-[22px]">
        <Logo alt="Screenbolt" className="h-5 w-auto brightness-0" />
      </Link>

      <WorkspaceSwitcher {...workspaces} />

      {/* The padding leaves room for the focus ring of the links. */}
      <div className="-mx-3.5 mt-2.5 flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pt-1">
        <nav aria-label="Main" className="flex flex-col gap-1">
          {navigation.map(({ label, to, icon: Icon, activeIcon: ActiveIcon, hasSubpages }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: !hasSubpages, includeSearch: false }}
              className="flex h-[46px] items-center gap-3 rounded-full px-4 text-base transition-colors"
              activeProps={{ className: 'bg-white text-ink' }}
              inactiveProps={{ className: 'text-ash hover:bg-mist hover:text-ink' }}
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <ActiveIcon width={20} height={20} className="text-cobalt flex-none" />
                  ) : (
                    <Icon width={20} height={20} className="flex-none" />
                  )}
                  {label}
                  {to === '/d/feedback' && newFeedback > 0 && (
                    <span className="bg-leaf text-ink ml-auto min-w-6 rounded-full px-[7px] py-[3px] text-center text-[13px] leading-[18px]">
                      {newFeedback}
                      <span className="sr-only"> new</span>
                    </span>
                  )}
                </>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto pt-7 pb-3">
          <PlanCard usage={usage} className="bg-white p-[18px]" />
        </div>
      </div>

      <AccountMenu user={user} onSignOut={onSignOut} />
    </aside>
  )
}
