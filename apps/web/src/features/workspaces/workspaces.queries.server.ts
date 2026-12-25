import { desc, eq, inArray } from 'drizzle-orm'
import { db } from '#/shared/db/client.ts'
import { firstRow } from '#/shared/db/first-row.ts'
import { users, videos, workspaceMembers, workspaces } from '#/shared/db/schema.ts'
import { isWorkspaceMember } from './workspace-members.queries.server.ts'

const MAX_WORKSPACES = 100

const withCounts = {
  id: workspaces.id,
  name: workspaces.name,
  videoCount: db.$count(videos, eq(videos.workspaceId, workspaces.id)),
  memberCount: db.$count(workspaceMembers, eq(workspaceMembers.workspaceId, workspaces.id)),
}

export async function getWorkspacesForUser(userId: string) {
  const joined = db
    .select({ id: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, userId))

  return db
    .select(withCounts)
    .from(workspaces)
    .where(inArray(workspaces.id, joined))
    .orderBy(desc(workspaces.createdAt))
    .limit(MAX_WORKSPACES)
}

export async function getWorkspace(id: string) {
  const [workspace] = await db.select(withCounts).from(workspaces).where(eq(workspaces.id, id)).limit(1)
  return workspace ?? null
}

export async function createWorkspace(userId: string, name: string) {
  return db.transaction(async (tx) => {
    const workspace = firstRow(
      await tx
        .insert(workspaces)
        .values({ name: name.trim() || 'Untitled workspace', userId })
        .returning(),
    )

    await tx.insert(workspaceMembers).values({ workspaceId: workspace.id, userId, role: 'owner' })

    return workspace
  })
}

export async function setActiveWorkspace(userId: string, workspaceId: string) {
  const isMember = await isWorkspaceMember(workspaceId, userId)
  if (!isMember) return null

  await db.update(users).set({ activeWorkspaceId: workspaceId }).where(eq(users.id, userId))
  return { id: workspaceId }
}

/** The database removes the videos, members, invites and devices with it. */
export async function deleteWorkspace(workspaceId: string): Promise<void> {
  await db.delete(workspaces).where(eq(workspaces.id, workspaceId))
}

export async function renameWorkspace(workspaceId: string, name: string) {
  const [workspace] = await db
    .update(workspaces)
    .set({ name, updatedAt: new Date() })
    .where(eq(workspaces.id, workspaceId))
    .returning()
  return workspace ?? null
}
