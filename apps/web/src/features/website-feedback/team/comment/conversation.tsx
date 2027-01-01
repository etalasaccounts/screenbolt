import type { ReactNode } from 'react'

import { formatDuration } from '#/shared/format.ts'
import { Avatar } from '#/shared/ui/avatar.tsx'
import { PlayIcon, RecordIcon } from '#/shared/ui/icons.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import type { FeedbackComment, FeedbackReply } from '../../types.ts'
import { firstName, formatWhen } from '../format.ts'

interface ConversationProps {
  comment: FeedbackComment
  replies: FeedbackReply[]
  viewerId: string
}

export function Conversation({ comment, replies, viewerId }: ConversationProps) {
  const client = firstName(comment.author)
  const last = replies.at(-1)
  const isWaitingForClient = comment.isFromVisitor && last && !last.isFromVisitor && !last.isSeen

  return (
    <div className="mt-[22px] mb-3.5">
      <ul className="flex flex-col gap-2.5">
        <Message author={comment.author} date={comment.createdAt} body={comment.body} />
        {replies.map((reply) => {
          const author = reply.isFromVisitor ? comment.author : (reply.author ?? 'Someone')
          return (
            <Message
              key={reply.id}
              author={author}
              isViewer={reply.authorId === viewerId}
              image={reply.authorImage}
              isFromTeam={!reply.isFromVisitor}
              date={reply.createdAt}
              body={reply.body}
            >
              {reply.video && <ReplyVideo video={reply.video} />}
            </Message>
          )
        })}
      </ul>
      {isWaitingForClient && (
        <p className="text-ash mx-2 mt-3 text-[15px] leading-[1.45]">
          Not seen yet. {client} sees it next time they open the website.
        </p>
      )}
      {comment.verdict && (
        <div className="mt-2.5">
          <Notice>
            {comment.verdict === 'good' ? `${client} says it looks good.` : `${client} opened this again.`}
          </Notice>
        </div>
      )}
    </div>
  )
}

interface MessageProps {
  author: string
  image?: string | null
  isViewer?: boolean
  isFromTeam?: boolean
  date: string
  body: string
  children?: ReactNode
}

function Message({ author, image, isViewer = false, isFromTeam = false, date, body, children }: MessageProps) {
  return (
    <li className={`rounded-[22px] p-4 ${isFromTeam ? 'bg-sky' : 'bg-white'}`}>
      <div className="flex items-center gap-2.5 text-[15px] leading-[1.3]">
        <Avatar name={author} image={image} tone={isFromTeam ? 'cobalt' : 'sky'} className="size-[34px] text-[13px]" />
        <span className="min-w-0 truncate">{isViewer ? 'You' : author}</span>
        <time dateTime={date} className={`ml-auto flex-none text-sm ${isFromTeam ? '' : 'text-ash'}`}>
          {formatWhen(date)}
        </time>
      </div>
      {body && <p className="mt-2.5 text-[17px] leading-[1.4] [overflow-wrap:anywhere] whitespace-pre-wrap">{body}</p>}
      {children}
    </li>
  )
}

function ReplyVideo({ video }: { video: NonNullable<FeedbackReply['video']> }) {
  return (
    <a
      href={`/watch/${video.id}`}
      target="_blank"
      rel="noopener"
      aria-label="Watch the recorded reply"
      className="group pressable relative mt-3 block aspect-[16/8] overflow-hidden rounded-2xl bg-white [--press:.99]"
    >
      {video.thumbnailUrl ? (
        <img src={video.thumbnailUrl} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <span className="text-cobalt flex size-full items-center justify-center">
          <RecordIcon width={36} height={36} />
        </span>
      )}
      {video.duration ? (
        <span className="absolute top-3 right-3 rounded-full bg-white/90 px-[11px] py-[5px] text-[13px] leading-[1.2] tabular-nums">
          {formatDuration(video.duration)}
        </span>
      ) : null}
      <span className="bg-cobalt absolute bottom-3 left-3 flex size-10 items-center justify-center rounded-full text-white transition-transform motion-safe:group-hover:scale-110">
        <PlayIcon width={16} height={16} />
      </span>
    </a>
  )
}
