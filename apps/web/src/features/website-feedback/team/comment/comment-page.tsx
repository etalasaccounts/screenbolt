import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { toast } from 'sonner'

import { ApiClientError } from '#/shared/http/api-fetch.ts'
import nothingHere from '#/shared/ui/art/nothing-here.svg'
import { buttonStyle } from '#/shared/ui/button.tsx'
import { LinkIcon } from '#/shared/ui/icons.tsx'
import { Message } from '#/shared/ui/message.tsx'
import type { FeedbackComment } from '../../types.ts'
import { BackLink } from '../back-link.tsx'
import { FeedbackDidNotLoad } from '../did-not-load.tsx'
import { firstName } from '../format.ts'
import { ArrowUpRightIcon, GlobeIcon, MonitorIcon } from '../icons.tsx'
import { PinnedScreenshot } from '../pinned-screenshot.tsx'
import { useComment, useCommentActions } from '../use-comments.ts'
import { useWebsites } from '../use-websites.ts'
import { AssigneeMenu } from './assignee-menu.tsx'
import { Conversation } from './conversation.tsx'
import { DeleteComment } from './delete-comment.tsx'
import { ReplyForm, type VideoReply } from './reply-form.tsx'
import { SendMenu } from './send-menu.tsx'
import { StatusControl } from './status-control.tsx'

interface CommentPageProps {
  id: string
  viewerId: string
  video: VideoReply
  onDeleted: () => void
}

export function CommentPage({ id, viewerId, video, onDeleted }: CommentPageProps) {
  const { data, error, refetch } = useComment(id)
  const websites = useWebsites()
  const { update, reply, remove } = useCommentActions(id)

  if (error instanceof ApiClientError && error.status === 404) {
    return (
      <Message
        art={nothingHere}
        title={
          <>
            This comment <em>isn’t here</em>
          </>
        }
        text="Someone may have deleted it, or it’s in another workspace."
      >
        <Link to="/d/feedback" className={buttonStyle({ tone: 'cobalt', size: 'lg' })}>
          Open feedback
        </Link>
      </Message>
    )
  }
  if (error) return <FeedbackDidNotLoad onRetry={() => void refetch()} />
  if (!data) {
    return (
      <div role="status" aria-label="Loading the comment" className="flex animate-pulse flex-wrap gap-[22px] pt-9">
        <div className="bg-mist aspect-[16/9.3] min-w-0 flex-[999_1_min(540px,100%)] rounded-[28px]" />
        <div className="bg-mist h-[420px] flex-[1_1_340px] rounded-[32px]" />
      </div>
    )
  }

  const { comment, replies } = data

  async function save(changes: Parameters<typeof update>[0]) {
    try {
      await update(changes)
    } catch {
      toast.error('That didn’t save. Try once more.')
    }
  }

  return (
    <div className="flex flex-wrap items-stretch gap-[22px]">
      <div className="min-w-0 flex-[999_1_min(540px,100%)]">
        <BackLink {...(!comment.website.isRemoved && { websiteId: comment.website.id })}>
          {comment.website.name}
        </BackLink>
        <PinnedScreenshot
          url={comment.screenshotUrl}
          pin={comment.pin}
          alt={`Screenshot of ${comment.pageTitle || comment.pageUrl}, with a pin on what the comment is about`}
          className={`mx-auto w-full rounded-[28px] ${comment.screenshotUrl ? '' : 'aspect-[16/7]'} ${isPhone(comment) ? 'max-w-[390px]' : ''}`}
        >
          The screenshot didn’t come through
        </PinnedScreenshot>
        <PageFacts comment={comment} />
        <div className="flex flex-wrap items-start justify-between gap-4 px-1 pt-[26px]">
          <h1 className="serif-title min-w-0 flex-[1_1_280px] text-[34px] [overflow-wrap:anywhere] whitespace-pre-wrap md:text-[42px]">
            {comment.body}
          </h1>
          <div className="flex flex-wrap gap-2">
            <SendMenu
              comment={comment}
              githubRepository={
                websites.data?.websites.find(({ id }) => id === comment.website.id)?.githubRepository ?? null
              }
            />
            <a href={comment.pageUrl} target="_blank" rel="noopener noreferrer" className={buttonStyle()}>
              <ArrowUpRightIcon />
              Open the page
            </a>
          </div>
        </div>
      </div>
      <section
        aria-label="Conversation"
        className="bg-fog flex min-w-0 flex-[1_1_340px] flex-col self-start rounded-[32px] p-3.5 md:min-h-[540px]"
      >
        <StatusControl value={comment.status} onChange={(status) => void save({ status })} />
        <AssigneeMenu
          assignee={comment.assignee}
          members={websites.data?.members ?? []}
          viewerId={viewerId}
          onChange={(assigneeId) => void save({ assigneeId })}
        />
        <Conversation comment={comment} replies={replies} viewerId={viewerId} />
        <ReplyForm client={firstName(comment.author)} video={video} onSend={reply} />
        <div className="mt-3">
          <DeleteComment
            isFromVisitor={comment.isFromVisitor}
            onDelete={async (options) => {
              try {
                await remove(options)
                toast.success(options.isVisitorBlocked ? 'Deleted, and the visitor is blocked' : 'Deleted')
                onDeleted()
              } catch {
                toast.error('Couldn’t delete that')
              }
            }}
          />
        </div>
      </section>
    </div>
  )
}

const isPhone = ({ screen }: FeedbackComment) => screen.width < screen.height

/** Where the client was, and with what. */
function PageFacts({ comment }: { comment: FeedbackComment }) {
  const { pageUrl, browser, screen } = comment
  return (
    <dl className="mt-3.5 flex flex-wrap gap-2">
      <Fact icon={<LinkIcon />} label="Page">
        {pageUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
      </Fact>
      {browser && (
        <Fact icon={<GlobeIcon />} label="Browser">
          {browser}
        </Fact>
      )}
      <Fact icon={<MonitorIcon />} label="Screen">
        {screen.width} by {screen.height}
      </Fact>
    </dl>
  )
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="bg-fog flex max-w-full items-center gap-2.5 rounded-[18px] px-4 py-3 text-[15px] leading-[1.3]">
      <span className="text-cobalt flex-none">{icon}</span>
      <dt className="sr-only">{label}</dt>
      <dd className="min-w-0 truncate">{children}</dd>
    </div>
  )
}
