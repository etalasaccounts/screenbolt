import { and, eq } from 'drizzle-orm'

import { db } from '#/shared/db/client.ts'
import { comments } from '#/shared/db/schema.ts'

export async function createComment(data: {
  content: string
  videoId: string
  userId: string
  parentId?: string | null
}) {
  const [comment] = await db
    .insert(comments)
    .values({
      content: data.content,
      videoId: data.videoId,
      userId: data.userId,
      parentId: data.parentId ?? null,
    })
    .returning()
  return comment
}

/** False when there is no such comment, or someone else wrote it. */
export async function deleteOwnComment(videoId: string, commentId: string, userId: string): Promise<boolean> {
  const deleted = await db
    .delete(comments)
    .where(and(eq(comments.id, commentId), eq(comments.videoId, videoId), eq(comments.userId, userId)))
    .returning({ id: comments.id })
  return deleted.length > 0
}
