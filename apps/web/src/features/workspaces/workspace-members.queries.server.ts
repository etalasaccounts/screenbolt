/**
 * Workspace membership database operations.
 */

import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from '#/shared/db/client.ts'
import { users, workspaceMembers, workspaces } from '#/shared/db/schema.ts'
import { getSeats, type Seats } from '#/shared/db/seats.queries.server.ts'

export { isWorkspaceMember } from '#/shared/db/active-workspace.queries.server.ts'

async function getOwnerId(workspaceId: string): Promise<string | null> {
  const [workspace] = await db
    .select({ ownerId: workspaces.userId })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
  return workspace?.ownerId ?? null
}

/** The seats of the plan that its owner pays for. Null when the workspace is gone. */
export async function getSeatsOfWorkspace(workspaceId: string): Promise<Seats | null> {
  const ownerId = await getOwnerId(workspaceId)
  return ownerId ? getSeats(ownerId) : null
}

/** Adds someone when the owner pays for a seat that is still free. Returns whether they are in. */
export async function takeSeat(workspaceId: string, userId: string): Promise<boolean> {
  const ownerId = await getOwnerId(workspaceId)
  if (!ownerId) return false
  return db.transaction(async (tx) => {
    const { hasBusiness, seats, people } = await getSeats(ownerId, tx, true)
    if (!hasBusiness) return false
    const [counted] = await tx
      .select({ userId: workspaceMembers.userId })
      .from(workspaceMembers)
      .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
      .where(and(eq(workspaces.userId, ownerId), eq(workspaceMembers.userId, userId)))
      .limit(1)
    if (!counted && people >= seats) return false
    await tx.insert(workspaceMembers).values({ workspaceId, userId, role: 'member' }).onConflictDoNothing()
    return true
  })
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
