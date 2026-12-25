import { useState } from 'react'

import { formatShortDate } from '#/shared/format.ts'
import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button } from '#/shared/ui/button.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { CommentForm } from './comment-form.tsx'

export interface SerializedComment {
  id: string
  content: string
  createdAt: string
  author: { name: string; image: string | null }
  /** The viewer wrote it. */
  isOwn: boolean
  replies: SerializedComment[]
}

interface CommentItemProps {
  comment: SerializedComment
  tone: 'sky' | 'leaf'
  /** Null for a visitor without an account. */
  onReply: ((content: string) => Promise<void>) | null
  onDelete: (id: string) => Promise<void>
}

const linkStyle =
  'h-8 cursor-pointer text-sm text-ash underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-cobalt'

export function CommentItem({ comment, tone, onReply, onDelete }: CommentItemProps) {
  const [isReplying, setReplying] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const { author, replies } = comment
  const [firstName] = author.name.split(' ')

  return (
    <li className="rounded-[22px] bg-white p-4">
      <div className="flex items-center gap-2.5 text-[15px] leading-[1.3]">
        <Avatar name={author.name} image={author.image} tone={tone} className="size-[34px] text-[13px]" />
        <span className="min-w-0 truncate">{comment.isOwn ? 'You' : author.name}</span>
        <time suppressHydrationWarning dateTime={comment.createdAt} className="text-ash ml-auto flex-none text-sm">
          {formatShortDate(comment.createdAt)}
        </time>
      </div>
      <p className="mt-2.5 text-base leading-[1.45] [overflow-wrap:anywhere] whitespace-pre-wrap">{comment.content}</p>
      {replies.length > 0 && (
        <ul className="mt-3.5 grid gap-2.5">
          {replies.map((reply) => (
            <li key={reply.id} className="flex gap-2.5">
              <Avatar name={reply.author.name} image={reply.author.image} className="size-7 text-[11px]" />
              <div className="min-w-0">
                <p className="bg-sky rounded-[5px_18px_18px_18px] px-3.5 py-2.5 text-[15px] leading-[1.4] [overflow-wrap:anywhere] whitespace-pre-wrap">
                  <span className="sr-only">{reply.author.name}: </span>
                  {reply.content}
                </p>
                {reply.isOwn && (
                  <button type="button" onClick={() => setDeleting(reply.id)} className={linkStyle}>
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {(onReply || comment.isOwn) && !isReplying && (
        <div className="mt-1.5 -mb-2 flex gap-4">
          {onReply && (
            <button type="button" onClick={() => setReplying(true)} className={linkStyle}>
              Reply
            </button>
          )}
          {comment.isOwn && (
            <button type="button" onClick={() => setDeleting(comment.id)} className={linkStyle}>
              Delete
            </button>
          )}
        </div>
      )}
      {onReply && isReplying && (
        <div className="mt-3.5">
          <CommentForm
            label={`Reply to ${comment.isOwn ? 'yourself' : firstName}`}
            draftKey={`reply-${comment.id}`}
            isAuthenticated
            isOpen
            tone="fog"
            onCancel={() => setReplying(false)}
            onPost={async (content) => {
              await onReply(content)
              setReplying(false)
            }}
          />
        </div>
      )}
      {deleting && (
        <div className="mt-3.5">
          <Notice>
            Delete this comment?{deleting === comment.id && replies.length > 0 && ' Replies to it go too.'}
            <span className="mt-2.5 flex flex-wrap gap-1.5">
              <Button tone="danger-white" onClick={() => void onDelete(deleting).finally(() => setDeleting(null))}>
                Delete
              </Button>
              <Button tone="white" onClick={() => setDeleting(null)}>
                Keep it
              </Button>
            </span>
          </Notice>
        </div>
      )}
    </li>
  )
}
