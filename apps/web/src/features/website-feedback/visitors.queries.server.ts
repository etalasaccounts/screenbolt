import { and, desc, eq } from 'drizzle-orm'

import { db } from '#/shared/db/client.ts'
import { firstRow } from '#/shared/db/first-row.ts'
import { feedbackComments, feedbackVisitors } from '#/shared/db/schema.ts'

/** Far more than one person writes about one website. */
const MAX_OWN_COMMENTS = 200

export async function findVisitor(websiteId: string, tokenHash: string) {
  const [visitor] = await db
    .select()
    .from(feedbackVisitors)
    .where(and(eq(feedbackVisitors.tokenHash, tokenHash), eq(feedbackVisitors.websiteId, websiteId)))
    .limit(1)
  return visitor ?? null
}

/** Adds the visitor, or changes the name of a visitor who was here before. */
export async function saveVisitor(websiteId: string, tokenHash: string, name: string) {
  return firstRow(
    await db
      .insert(feedbackVisitors)
      .values({ websiteId, tokenHash, name })
      .onConflictDoUpdate({
        target: feedbackVisitors.tokenHash,
        set: { name },
        setWhere: eq(feedbackVisitors.websiteId, websiteId),
      })
      .returning(),
  )
}

export async function listOwnComments(visitorId: string) {
  return db
    .select()
    .from(feedbackComments)
    .where(eq(feedbackComments.visitorId, visitorId))
    .orderBy(desc(feedbackComments.createdAt))
    .limit(MAX_OWN_COMMENTS)
}

export async function getOwnComment(visitorId: string, id: string) {
  const [comment] = await db
    .select()
    .from(feedbackComments)
    .where(and(eq(feedbackComments.id, id), eq(feedbackComments.visitorId, visitorId)))
    .limit(1)
  return comment ?? null
}
