import type { SerializedComment } from './comment-item.tsx'

interface CommentRow {
  id: string
  content: string
  createdAt: Date
  user: { id: string; name: string | null; avatarUrl: string | null }
}

function serialize(comment: CommentRow, viewerId: string | undefined) {
  return {
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    author: { name: comment.user.name ?? 'Someone', image: comment.user.avatarUrl },
    isOwn: comment.user.id === viewerId,
  }
}

/** Anyone with the link sees the comments, so this leaves out the email addresses and ids of people. */
export function serializeComments(
  comments: (CommentRow & { replies: CommentRow[] })[],
  viewerId: string | undefined,
): SerializedComment[] {
  return comments.map((comment) => ({
    ...serialize(comment, viewerId),
    replies: comment.replies.map((reply) => ({ ...serialize(reply, viewerId), replies: [] })),
  }))
}
