import { Link } from '@tanstack/react-router'

import { buttonStyle } from '#/shared/ui/button.tsx'
import { PlusIcon, UserIcon } from '#/shared/ui/icons.tsx'
import { BackLink } from '../back-link.tsx'
import { FeedbackDidNotLoad } from '../did-not-load.tsx'
import { GlobeIcon, SettingsIcon } from '../icons.tsx'
import { type BoardFilter, useComments } from '../use-comments.ts'
import { useWebsites } from '../use-websites.ts'
import { AddWebsite } from '../websites/add-website.tsx'
import { WebsiteProgress } from '../websites/website-progress.tsx'
import { BoardColumn } from './board-column.tsx'
import { FilterMenu } from './filter-menu.tsx'

interface FeedbackBoardProps {
  filter: BoardFilter
  onFilter: (filter: BoardFilter) => void
}

/** All comments of the workspace. Before the first one, it helps to get the button on a website. */
export function FeedbackBoard({ filter, onFilter }: FeedbackBoardProps) {
  const { data, isError, refetch } = useWebsites()
  const columns = [
    { title: 'New', dot: 'bg-leaf', comments: useComments('new', filter) },
    { title: 'Doing', dot: 'bg-cobalt', comments: useComments('doing', filter) },
    { title: 'Done', dot: 'bg-[#b9bfc3]', comments: useComments('done', filter) },
  ]

  if (isError || columns.some(({ comments }) => comments.isError)) {
    const retry = () => Promise.all([refetch(), ...columns.map(({ comments }) => comments.refetch())])
    return <FeedbackDidNotLoad onRetry={() => void retry()} />
  }

  const { websites = [], members = [] } = data ?? {}
  const selected = websites.find(({ id }) => id === filter.websiteId)
  const [newest] = websites
  const hasNoComments = !filter.assigneeId && columns.every(({ comments }) => comments.data?.pages[0]?.total === 0)
  // An address can name a website that was removed. Its columns are then empty, and there is nothing to help with.
  const waiting = filter.websiteId ? selected : newest
  if (data && hasNoComments && waiting) {
    return (
      <>
        {websites.length > 1 && <BackLink>All feedback</BackLink>}
        <WebsiteProgress key={waiting.id} website={waiting} />
      </>
    )
  }
  if (data && hasNoComments && !filter.websiteId) return <AddWebsite />

  const only = selected ?? (websites.length === 1 ? newest : undefined)
  const setUpStyle = buttonStyle()
  const setUp = (
    <>
      <SettingsIcon />
      Set up
    </>
  )

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-4">
        <h1 className="serif-title text-[44px] md:text-[46px]">
          Website <em>feedback</em>
        </h1>
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Website"
            icon={<GlobeIcon />}
            all="All websites"
            options={websites}
            value={filter.websiteId}
            onChange={(websiteId) => onFilter({ ...filter, websiteId })}
          />
          <FilterMenu
            label="Who is on it"
            icon={<UserIcon />}
            all="Everyone"
            options={members}
            value={filter.assigneeId}
            onChange={(assigneeId) => onFilter({ ...filter, assigneeId })}
          />
          {only ? (
            <Link to="/d/feedback/websites/$id" params={{ id: only.id }} className={setUpStyle}>
              {setUp}
            </Link>
          ) : (
            <Link to="/d/feedback/websites" className={setUpStyle}>
              {setUp}
            </Link>
          )}
          <Link to="/d/feedback/websites/add" className={buttonStyle({ tone: 'cobalt' })}>
            <PlusIcon />
            Add a website
          </Link>
        </div>
      </header>
      <div className="mt-[30px] flex flex-wrap items-start gap-3">
        {columns.map((column) => (
          <BoardColumn key={column.title} {...column} />
        ))}
      </div>
    </>
  )
}
