import { and, asc, count, desc, eq, inArray, isNull, lt, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

import { db } from '#/shared/db/client.ts'
import { firstRow } from '#/shared/db/first-row.ts'
import {
  feedbackComments,
  feedbackReplies,
  feedbackVisitors,
  users,
  videos,
  websites,
  workspaceMembers,
} from '#/shared/db/schema.ts'

const MAX_REPLIES = 200

export type NewComment = typeof feedbackComments.$inferInsert
export type CommentStatus = (typeof feedbackComments.$inferSelect)['status']

/** Saves a comment. Returns false when a comment with this id exists. */
export async function addComment(values: NewComment): Promise<boolean> {
  const rows = await db
    .insert(feedbackComments)
    .values(values)
    .onConflictDoNothing()
    .returning({ id: feedbackComments.id })
  return rows.length > 0
}

// The team ------------------------------------------------------------------

/** One page of comments, newest first. `before` is the last comment of the previous page. */
export async function listComments(
  workspaceId: string,
  { before, limit, ...filter }: CommentFilter & { before?: { createdAt: Date; id: string } | undefined; limit: number },
): Promise<TeamComment[]> {
  return selectForTeam()
    .where(
      and(
        matches(workspaceId, filter),
        before &&
          or(
            lt(feedbackComments.createdAt, before.createdAt),
            and(eq(feedbackComments.createdAt, before.createdAt), lt(feedbackComments.id, before.id)),
          ),
      ),
    )
    .orderBy(desc(feedbackComments.createdAt), desc(feedbackComments.id))
    .limit(limit)
}

export interface CommentFilter {
  status?: CommentStatus | undefined
  websiteId?: string | undefined
  assigneeId?: string | undefined
}

const matches = (workspaceId: string, { status, websiteId, assigneeId }: CommentFilter) =>
  and(
    eq(websites.workspaceId, workspaceId),
    status && eq(feedbackComments.status, status),
    websiteId ? eq(websites.id, websiteId) : undefined,
    assigneeId ? eq(feedbackComments.assigneeId, assigneeId) : undefined,
  )

export async function countComments(workspaceId: string, filter: CommentFilter): Promise<number> {
  const rows = await db
    .select({ total: count() })
    .from(feedbackComments)
    .innerJoin(websites, eq(websites.id, feedbackComments.websiteId))
    .where(matches(workspaceId, filter))
  return firstRow(rows).total
}

const assignees = alias(users, 'assignee')

function selectForTeam() {
  return db
    .select({
      comment: feedbackComments,
      website: { id: websites.id, name: websites.name, removedAt: websites.removedAt },
      visitorName: feedbackVisitors.name,
      authorName: users.name,
      assignee: {
        id: assignees.id,
        name: assignees.name,
        email: assignees.email,
        image: assignees.image,
        avatarUrl: assignees.avatarUrl,
      },
      /** Null when the assignee left the workspace. */
      assigneeMembership: workspaceMembers.userId,
      replyCount: db.$count(feedbackReplies, eq(feedbackReplies.commentId, feedbackComments.id)),
    })
    .from(feedbackComments)
    .innerJoin(websites, eq(websites.id, feedbackComments.websiteId))
    .leftJoin(feedbackVisitors, eq(feedbackVisitors.id, feedbackComments.visitorId))
    .leftJoin(users, eq(users.id, feedbackComments.authorId))
    .leftJoin(assignees, eq(assignees.id, feedbackComments.assigneeId))
    .leftJoin(
      workspaceMembers,
      and(
        eq(workspaceMembers.workspaceId, websites.workspaceId),
        eq(workspaceMembers.userId, feedbackComments.assigneeId),
      ),
    )
    .$dynamic()
}

export type TeamComment = Awaited<ReturnType<typeof selectForTeam>>[number]

export async function getComment(workspaceId: string, id: string): Promise<TeamComment | null> {
  const [row] = await selectForTeam()
    .where(and(eq(feedbackComments.id, id), eq(websites.workspaceId, workspaceId)))
    .limit(1)
  return row ?? null
}

/** The caller has checked that the comment is in the workspace. */
export async function updateComment(
  id: string,
  values: Partial<Pick<NewComment, 'status' | 'verdict' | 'assigneeId'>>,
): Promise<void> {
  await db.update(feedbackComments).set(values).where(eq(feedbackComments.id, id))
}

/** Deletes a comment, and stops its visitor from writing more when `visitorToBlock` is set. */
export async function deleteComment(id: string, visitorToBlock: string | null): Promise<void> {
  await db.transaction(async (tx) => {
    if (visitorToBlock) {
      await tx.update(feedbackVisitors).set({ blockedAt: new Date() }).where(eq(feedbackVisitors.id, visitorToBlock))
    }
    await tx.delete(feedbackComments).where(eq(feedbackComments.id, id))
  })
}

export async function isVideoInWorkspace(workspaceId: string, videoId: string): Promise<boolean> {
  const rows = await db
    .select({ id: videos.id })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.workspaceId, workspaceId)))
    .limit(1)
  return rows.length > 0
}

// Replies ---------------------------------------------------------------------

export async function addReply(values: typeof feedbackReplies.$inferInsert): Promise<string> {
  return firstRow(await db.insert(feedbackReplies).values(values).returning({ id: feedbackReplies.id })).id
}

export async function listReplies(commentIds: string[]) {
  if (commentIds.length === 0) return []
  return db
    .select({
      reply: feedbackReplies,
      authorName: users.name,
      authorImage: users.image,
      authorAvatarUrl: users.avatarUrl,
      video: { id: videos.id, duration: videos.duration, thumbnailUrl: videos.thumbnailUrl },
    })
    .from(feedbackReplies)
    .leftJoin(users, eq(users.id, feedbackReplies.authorId))
    .leftJoin(videos, eq(videos.id, feedbackReplies.videoId))
    .where(inArray(feedbackReplies.commentId, commentIds))
    .orderBy(asc(feedbackReplies.createdAt))
    .limit(MAX_REPLIES * commentIds.length)
}

export type ReplyRow = Awaited<ReturnType<typeof listReplies>>[number]

export async function markRepliesSeen(commentId: string): Promise<void> {
  await db
    .update(feedbackReplies)
    .set({ seenAt: new Date() })
    .where(
      and(
        eq(feedbackReplies.commentId, commentId),
        eq(feedbackReplies.isFromVisitor, false),
        isNull(feedbackReplies.seenAt),
      ),
    )
}
