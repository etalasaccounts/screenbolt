import { Link } from '@tanstack/react-router'

import { formatShortDate } from '#/shared/format.ts'
import { buttonStyle } from '#/shared/ui/button.tsx'
import { ChevronRightIcon, PlusIcon } from '#/shared/ui/icons.tsx'
import { RowIcon } from '#/shared/ui/section.tsx'
import type { Website } from '../../types.ts'
import { BackLink } from '../back-link.tsx'
import { FeedbackDidNotLoad } from '../did-not-load.tsx'
import { readButtonState } from '../format.ts'
import { GlobeIcon } from '../icons.tsx'
import { useWebsites } from '../use-websites.ts'
import { AddWebsite } from './add-website.tsx'

export function WebsiteList({ workspaceName }: { workspaceName: string }) {
  const { data, isError, refetch } = useWebsites()
  if (isError) return <FeedbackDidNotLoad onRetry={() => void refetch()} />
  if (data?.websites.length === 0) return <AddWebsite />

  return (
    <div className="mx-auto max-w-[860px]">
      <BackLink>Feedback</BackLink>
      <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-4">
        <h1 className="serif-title text-[44px] [overflow-wrap:anywhere] md:text-[46px]">
          {workspaceName} <em>websites</em>
        </h1>
        <Link to="/d/feedback/websites/add" className={buttonStyle({ tone: 'cobalt' })}>
          <PlusIcon />
          Add a website
        </Link>
      </header>
      {data ? (
        <ul className="mt-[30px] flex flex-col gap-2.5">
          {data.websites.map((website) => (
            <WebsiteRow key={website.id} website={website} />
          ))}
        </ul>
      ) : (
        <div role="status" aria-label="Loading your websites" className="mt-[30px] animate-pulse">
          <div className="bg-mist h-[84px] rounded-[28px]" />
          <div className="bg-mist mt-2.5 h-[84px] rounded-[28px]" />
        </div>
      )}
    </div>
  )
}

function WebsiteRow({ website }: { website: Website }) {
  const { id, name, host, newCount, doingCount } = website
  return (
    <li>
      <Link
        to="/d/feedback/websites/$id"
        params={{ id }}
        className="bg-fog hover:bg-mist flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-[28px] p-4 text-[15px] transition-colors"
      >
        <RowIcon>
          <GlobeIcon width={22} height={22} className="text-cobalt" />
        </RowIcon>
        <span className="min-w-0 flex-[1_1_180px] text-lg leading-[1.35] [overflow-wrap:anywhere]">
          {name}
          <span className="text-ash block text-[15px]">{host}</span>
        </span>
        <ButtonProblem website={website} />
        {doingCount > 0 && <span className="text-ash">{doingCount} being worked on</span>}
        {newCount > 0 && <span className="bg-leaf rounded-full px-3.5 py-1.5">{newCount} new</span>}
        <ChevronRightIcon className="max-md:hidden" />
      </Link>
    </li>
  )
}

/** What the team should know about the button. Without a problem and without open comments, all is done. */
function ButtonProblem({ website }: { website: Website }) {
  const { state } = readButtonState(website)
  if (website.unknownHost) return <span className="text-danger">On a different site</span>
  if (state === 'waiting') return <span className="text-ash">Waiting for the code</span>
  if (state === 'hidden') return <span className="text-ash">Button is hidden</span>
  if (state === 'gone' && website.lastSeenAt) {
    return <span className="text-danger">Button not seen since {formatShortDate(website.lastSeenAt)}</span>
  }
  return website.newCount + website.doingCount === 0 && <span className="text-ash">All caught up</span>
}
