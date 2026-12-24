import { eq } from "drizzle-orm";
import { db } from "./client";
import { users, workspaces, workspaceMembers } from "./schema";

/**
 * Ensure a user has an active workspace, provisioning one if needed.
 * If the user has an activeWorkspaceId, returns it unchanged.
 * If the user has no activeWorkspaceId, creates a "Personal" workspace,
 * adds the user as its owner member, updates the user's activeWorkspaceId,
 * and returns the new id.
 *
 * @param userId - The user ID
 * @returns The active workspace ID (existing or newly created)
 */
export async function ensureActiveWorkspace(userId: string): Promise<string | null> {
  // First, check if user already has an active workspace
  const [user] = await db
    .select({ activeWorkspaceId: users.activeWorkspaceId })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) return null;
  if (user.activeWorkspaceId) return user.activeWorkspaceId;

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
