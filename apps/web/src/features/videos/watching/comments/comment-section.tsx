import { useRouter } from '@tanstack/react-router'
import type { Ref } from 'react'
import { toast } from 'sonner'

import { apiFetch, apiPost } from '#/shared/http/api-fetch.ts'
import noComments from '#/shared/ui/art/no-comments.svg'
import { buttonStyle } from '#/shared/ui/button.tsx'
import { CommentForm } from './comment-form.tsx'
import { CommentItem, type SerializedComment } from './comment-item.tsx'

interface CommentSectionProps {
  videoId: string
  comments: SerializedComment[]
  isAuthenticated: boolean
  /** A visitor first sees an invitation to log in, and the field once they want to say something. */
  isWriting: boolean
  inputRef: Ref<HTMLTextAreaElement>
}

export function CommentSection({ videoId, comments, isAuthenticated, isWriting, inputRef }: CommentSectionProps) {
  const router = useRouter()

  async function post(content: string, parentId?: string) {
    await apiPost(`/api/videos/${videoId}/comments`, { content, ...(parentId && { parentId }) })
    await router.invalidate()
  }

  async function remove(id: string) {
    try {
      await apiFetch(`/api/videos/${videoId}/comments/${id}`, { method: 'DELETE' })
      await router.invalidate()
    } catch {
      toast.error('Couldn’t delete that')
    }
  }

  return (
    <>
      <h2 className="mb-4 ml-2 font-serif text-[28px] leading-[1.1] tracking-[-.025em]">Comments</h2>
      {isWriting ? (
        <CommentForm
          label="Add a comment"
          draftKey={`comment-${videoId}`}
          isAuthenticated={isAuthenticated}
          inputRef={inputRef}
          isOpen={!isAuthenticated}
          tone="white"
          onPost={(content) => post(content)}
        />
      ) : (
        <p className="flex items-center justify-between gap-3 rounded-full bg-white py-2 pr-2 pl-5 text-base leading-[1.3]">
          Want to reply?
          <a href={`/login?${new URLSearchParams({ callbackUrl: `/watch/${videoId}` })}`} className={buttonStyle()}>
            Log in
          </a>
        </p>
      )}
      {comments.length === 0 ? (
        <div className="flex flex-col items-center px-2.5 py-10 text-center">
          <img src={noComments} alt="" width={96} height={82} className="w-24" />
          <p className="text-ash mt-[18px] text-[17px] leading-[1.45]">
            No comments yet.
            <br />
            They’ll show up here.
          </p>
        </div>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          {comments.map((comment, index) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              tone={index % 2 ? 'sky' : 'leaf'}
              onReply={isAuthenticated ? (content) => post(content, comment.id) : null}
              onDelete={remove}
            />
          ))}
        </ul>
      )}
    </>
  )
}
