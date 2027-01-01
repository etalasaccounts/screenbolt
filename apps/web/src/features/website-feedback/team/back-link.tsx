import { Link } from '@tanstack/react-router'

import { ChevronLeftIcon } from './icons.tsx'

/** Back to the board, for one website when `websiteId` is set. */
export function BackLink({ websiteId, children }: { websiteId?: string; children: string }) {
  return (
    <Link
      to="/d/feedback"
      search={websiteId ? { website: websiteId } : {}}
      className="text-ash hover:text-ink mb-1.5 ml-1 inline-flex h-11 max-w-full items-center gap-2 rounded-full text-base transition-colors"
    >
      <ChevronLeftIcon width={16} height={16} className="flex-none" />
      <span className="truncate">{children}</span>
    </Link>
  )
}
