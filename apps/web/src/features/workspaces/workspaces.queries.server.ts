import { eq, desc, inArray } from "drizzle-orm";
import { db } from "#/shared/db/client";
import { workspaces, users, videos, workspaceMembers } from "#/shared/db/schema";
import { isWorkspaceMember } from "./workspace-members.queries.server";
import { firstRow } from "#/shared/db/first-row";

export async function getWorkspacesForUser(userId: string) {
  const memberships = await db
    .select({ workspaceId: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, userId));

  const workspaceIds = memberships.map((m) => m.workspaceId);
  if (workspaceIds.length === 0) return [];

  return db.query.workspaces.findMany({
    where: inArray(workspaces.id, workspaceIds),
    orderBy: desc(workspaces.createdAt),
    with: {
      videos: { columns: { id: true } },
      members: { columns: { userId: true } },
    },
  });
}

export async function getWorkspace(id: string) {
  return (
    (await db.query.workspaces.findFirst({
      where: eq(workspaces.id, id),
      with: {
        videos: { columns: { id: true } },
        members: { columns: { userId: true } },
      },
    })) ?? null
  );
}

export async function createWorkspace(userId: string, name: string) {
  return db.transaction(async (tx) => {
    const workspace = firstRow(
      await tx
        .insert(workspaces)
        .values({ name: name.trim() || "Untitled workspace", userId })
        .returning(),
    );

    await tx.insert(workspaceMembers).values({ workspaceId: workspace.id, userId, role: "owner" });

    return workspace;
  });
}

export async function setActiveWorkspace(userId: string, workspaceId: string) {
  const isMember = await isWorkspaceMember(workspaceId, userId);
  if (!isMember) return null;

  await db.update(users).set({ activeWorkspaceId: workspaceId }).where(eq(users.id, userId));
  return { id: workspaceId };
}

export async function countVideos(workspaceId: string) {
  const rows = await db.select({ id: videos.id }).from(videos).where(eq(videos.workspaceId, workspaceId));
  return rows.length;
}

export async function renameWorkspace(workspaceId: string, name: string) {
  const [workspace] = await db
    .update(workspaces)
    .set({ name, updatedAt: new Date() })
    .where(eq(workspaces.id, workspaceId))
    .returning();
  return workspace ?? null;
}
