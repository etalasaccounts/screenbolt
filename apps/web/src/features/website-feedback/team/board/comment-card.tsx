import { Link } from '@tanstack/react-router'

import { Avatar } from '#/shared/ui/avatar.tsx'
import type { FeedbackComment } from '../../types.ts'
import { firstName, formatWhen } from '../format.ts'
import { CommentIcon } from '../icons.tsx'
import { PinnedScreenshot } from '../pinned-screenshot.tsx'

export function CommentCard({ comment }: { comment: FeedbackComment }) {
  const { id, author, body, pageTitle, pin, screen, screenshotUrl, replyCount, assignee, createdAt } = comment
  return (
    <li>
      <Link
        to="/d/feedback/$id"
        params={{ id }}
        className="focus-visible:outline-cobalt block rounded-3xl bg-white p-2 pb-3.5 transition-shadow hover:shadow-[0_14px_30px_-18px_rgba(4,24,42,.4)] focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <PinnedScreenshot
          url={screenshotUrl}
          pin={pin}
          screen={screen}
          alt=""
          className="aspect-[16/8.6] rounded-[18px]"
        />
        <span className="mx-2 mt-3.5 mb-3 line-clamp-4 text-[17px] leading-[1.35] tracking-[-.01em] [overflow-wrap:anywhere]">
          {body}
        </span>
        <span className="text-ash mx-2 flex items-center gap-[9px] text-sm leading-[1.4]">
          <Avatar name={author} className="size-7 text-[11px]" />
          <span className="min-w-0 truncate">{[firstName(author), pageTitle].filter(Boolean).join(', ')}</span>
          {replyCount > 0 && (
            <span className="flex flex-none items-center gap-1.5">
              <CommentIcon width={16} height={16} />
              {replyCount}
              <span className="sr-only">{replyCount === 1 ? 'reply' : 'replies'}</span>
            </span>
          )}
          <span className="ml-auto flex-none">
            {assignee ? (
              <>
                <Avatar name={assignee.name} image={assignee.image} className="size-7 text-[11px]" />
                <span className="sr-only">{assignee.name} is on it</span>
              </>
            ) : (
              formatWhen(createdAt)
            )}
          </span>
        </span>
      </Link>
    </li>
  )
}
