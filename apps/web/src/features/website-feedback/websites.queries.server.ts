import { and, asc, count, desc, eq, inArray, isNull, lt, ne, or, sql } from 'drizzle-orm'

import { db } from '#/shared/db/client.ts'
import { firstRow } from '#/shared/db/first-row.ts'
import { feedbackComments, users, websites, workspaceMembers, workspaces } from '#/shared/db/schema.ts'

/** Far more than a workspace has. It keeps the list from growing without end. */
const MAX_WEBSITES = 200

const inWorkspace = (workspaceId: string, id: string) =>
  and(eq(websites.id, id), eq(websites.workspaceId, workspaceId), isNull(websites.removedAt))

export async function listWebsites(workspaceId: string) {
  return db
    .select({
      website: websites,
      newCount: count(sql`case when ${feedbackComments.status} = 'new' then 1 end`),
      doingCount: count(sql`case when ${feedbackComments.status} = 'doing' then 1 end`),
      totalCount: count(feedbackComments.id),
    })
    .from(websites)
    .leftJoin(feedbackComments, eq(feedbackComments.websiteId, websites.id))
    .where(and(eq(websites.workspaceId, workspaceId), isNull(websites.removedAt)))
    .groupBy(websites.id)
    .orderBy(desc(websites.createdAt))
    .limit(MAX_WEBSITES)
}

export async function listWebsitesOf(workspaceIds: string[]) {
  if (workspaceIds.length === 0) return []
  return db
    .select()
    .from(websites)
    .where(and(inArray(websites.workspaceId, workspaceIds), isNull(websites.removedAt)))
    .orderBy(desc(websites.createdAt))
    .limit(MAX_WEBSITES)
}

export async function getWebsite(workspaceId: string, id: string) {
  const [website] = await db.select().from(websites).where(inWorkspace(workspaceId, id)).limit(1)
  return website ?? null
}

/** Returns null when the workspace already has a website with this address. */
export async function addWebsite(values: Pick<typeof websites.$inferInsert, 'workspaceId' | 'code' | 'name' | 'host'>) {
  const [website] = await db.insert(websites).values(values).onConflictDoNothing().returning()
  return website ?? null
}

export async function updateWebsite(
  workspaceId: string,
  id: string,
  values: Partial<Pick<typeof websites.$inferInsert, 'name' | 'audience' | 'isHidden' | 'extraHosts' | 'unknownHost'>>,
) {
  const [website] = await db.update(websites).set(values).where(inWorkspace(workspaceId, id)).returning()
  return website ?? null
}

/** The website disappears from the lists and its button stops. The comments stay. */
export async function removeWebsite(workspaceId: string, id: string): Promise<boolean> {
  const rows = await db
    .update(websites)
    .set({ removedAt: new Date() })
    .where(inWorkspace(workspaceId, id))
    .returning({ id: websites.id })
  return rows.length > 0
}

/** For the line of code on the website. Includes a removed website, to say that its link is switched off. */
export async function getWebsiteByCode(code: string) {
  const [row] = await db
    .select({ website: websites, workspaceName: workspaces.name })
    .from(websites)
    .innerJoin(workspaces, eq(workspaces.id, websites.workspaceId))
    .where(eq(websites.code, code))
    .limit(1)
  return row ? { ...row.website, workspaceName: row.workspaceName } : null
}

/** Writes at most once a minute, because every visit of the website asks for this. */
export async function markWebsiteSeen(id: string): Promise<void> {
  const minuteAgo = new Date(Date.now() - 60_000)
  await db
    .update(websites)
    .set({ lastSeenAt: new Date() })
    .where(and(eq(websites.id, id), or(isNull(websites.lastSeenAt), lt(websites.lastSeenAt, minuteAgo))))
}

export async function markUnknownHost(id: string, host: string): Promise<void> {
  await db
    .update(websites)
    .set({ unknownHost: host })
    .where(and(eq(websites.id, id), or(isNull(websites.unknownHost), ne(websites.unknownHost, host))))
}

export async function countNewComments(workspaceId: string): Promise<number> {
  const row = firstRow(
    await db
      .select({ total: count() })
      .from(feedbackComments)
      .innerJoin(websites, eq(websites.id, feedbackComments.websiteId))
      .where(and(eq(websites.workspaceId, workspaceId), eq(feedbackComments.status, 'new'))),
  )
  return row.total
}

/** The people who can take a comment. */
export async function listMembers(workspaceId: string) {
  return db
    .select({ id: users.id, name: users.name, email: users.email, image: users.image, avatarUrl: users.avatarUrl })
    .from(workspaceMembers)
    .innerJoin(users, eq(users.id, workspaceMembers.userId))
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .orderBy(asc(workspaceMembers.createdAt))
    .limit(MAX_WEBSITES)
}
