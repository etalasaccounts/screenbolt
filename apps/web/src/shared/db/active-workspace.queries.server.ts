import { and, asc, eq } from "drizzle-orm";
import { db } from "./client";
import { users, workspaces, workspaceMembers } from "./schema";

export async function isWorkspaceMember(workspaceId: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ userId: workspaceMembers.userId })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
    .limit(1);
  return !!row;
}

/**
 * The workspace that a user works in. Everything in it is open to them, so this
 * checks on every request that they are still a member. Someone who was removed
 * moves to their oldest workspace, or to a new "Personal" one when they have none.
 */
export async function ensureActiveWorkspace(userId: string): Promise<string | null> {
  const [user] = await db
    .select({ activeWorkspaceId: users.activeWorkspaceId })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) return null;
  if (user.activeWorkspaceId && (await isWorkspaceMember(user.activeWorkspaceId, userId))) return user.activeWorkspaceId;

  const [membership] = await db
    .select({ workspaceId: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, userId))
    .orderBy(asc(workspaceMembers.createdAt))
    .limit(1);
  if (membership) {
    await db.update(users).set({ activeWorkspaceId: membership.workspaceId }).where(eq(users.id, userId));
    return membership.workspaceId;
  }

  return db.transaction(async (tx) => {
    const [workspace] = await tx
      .insert(workspaces)
      .values({ name: "Personal", userId })
      .returning();

    if (!workspace) return null;

    await tx.insert(workspaceMembers).values({ workspaceId: workspace.id, userId, role: "owner" });
    await tx.update(users).set({ activeWorkspaceId: workspace.id }).where(eq(users.id, userId));

    return workspace.id;
  });
}
