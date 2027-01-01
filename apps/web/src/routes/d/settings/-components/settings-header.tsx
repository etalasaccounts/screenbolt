import { Link } from '@tanstack/react-router'

import { PageHeader } from '#/shared/ui/page-header.tsx'

const tabs = [
  { label: 'Account', to: '/d/settings' },
  { label: 'Plan', to: '/d/settings/billing' },
] as const

/** The account and the plan are two pages with the same header. */
export function SettingsHeader({ page }: { page: 'account' | 'plan' }) {
  return (
    <PageHeader>
      <h1 className="serif-title text-[44px] md:text-[46px]">
        Your <em>{page}</em>
      </h1>
      <nav aria-label="Your account" className="bg-fog flex gap-1 rounded-full p-1">
        {tabs.map(({ label, to }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true, includeSearch: false }}
            className="pressable flex h-[42px] items-center rounded-full px-[22px] text-base"
            activeProps={{ className: 'bg-white' }}
            inactiveProps={{ className: 'text-ash hover:text-ink' }}
          >
            {label}
          </Link>
        ))}
      </nav>
    </PageHeader>
  )
}
