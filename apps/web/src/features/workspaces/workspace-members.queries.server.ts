/**
 * Workspace membership database operations.
 */

import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from '#/shared/db/client.ts'
import { users, workspaceMembers } from '#/shared/db/schema.ts'

export { isWorkspaceMember } from '#/shared/db/active-workspace.queries.server.ts'

export async function addWorkspaceMember(workspaceId: string, userId: string, role: 'owner' | 'member'): Promise<void> {
  await db.insert(workspaceMembers).values({ workspaceId, userId, role }).onConflictDoNothing()
}

export async function getWorkspaceMemberRole(workspaceId: string, userId: string): Promise<'owner' | 'member' | null> {
  const [row] = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
    .limit(1)
  return row?.role ?? null
}

const MAX_MEMBERS = 500

export async function listWorkspaceMembers(workspaceId: string) {
  return db
    .select({
      userId: workspaceMembers.userId,
      name: users.name,
      email: users.email,
      image: sql<string | null>`coalesce(${users.avatarUrl}, ${users.image})`,
      role: workspaceMembers.role,
      createdAt: workspaceMembers.createdAt,
    })
    .from(workspaceMembers)
    .innerJoin(users, eq(workspaceMembers.userId, users.id))
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .orderBy(asc(workspaceMembers.createdAt), asc(workspaceMembers.userId))
    .limit(MAX_MEMBERS)
}

export async function removeWorkspaceMember(workspaceId: string, userId: string): Promise<void> {
  await db
    .delete(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
}
