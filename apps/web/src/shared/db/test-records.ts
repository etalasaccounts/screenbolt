/** Records for the tests that use a real database. */
import { sql } from 'drizzle-orm'
import { db } from './client.ts'
import { firstRow } from './first-row.ts'
import { users, videos, workspaceMembers, workspaces } from './schema.ts'

export async function emptyDatabase() {
  await db.execute(sql`truncate table users, verification_tokens, pairing_requests, paid_orders cascade`)
}

export async function addUser(values: Partial<typeof users.$inferInsert> = {}) {
  return firstRow(
    await db
      .insert(users)
      .values({ name: 'Dana', ...values })
      .returning(),
  )
}

export async function addWorkspace(ownerId: string, name = 'Team') {
  const workspace = firstRow(await db.insert(workspaces).values({ name, userId: ownerId }).returning())
  await db.insert(workspaceMembers).values({ workspaceId: workspace.id, userId: ownerId, role: 'owner' })
  return workspace
}

export async function addMember(workspaceId: string, userId: string) {
  await db.insert(workspaceMembers).values({ workspaceId, userId })
}

export async function addVideo(userId: string, workspaceId: string, values: Partial<typeof videos.$inferInsert> = {}) {
  return firstRow(
    await db
      .insert(videos)
      .values({ title: 'Demo', userId, workspaceId, ...values })
      .returning(),
  )
}
