import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { ensureActiveWorkspace, isWorkspaceMember } from "./active-workspace.queries.server";
import { db } from "./client";
import { users, workspaceMembers } from "./schema";
import { addUser, addWorkspace, emptyDatabase } from "./test-records";

beforeEach(emptyDatabase);

async function activeWorkspaceOf(userId: string) {
  const [user] = await db.select({ id: users.activeWorkspaceId }).from(users).where(eq(users.id, userId));
  return user?.id;
}

describe("ensureActiveWorkspace", () => {
  it("keeps the active workspace of a member", async () => {
    const owner = await addUser();
    const team = await addWorkspace(owner.id);
    const member = await addUser({ activeWorkspaceId: team.id });
    await addWorkspace(member.id, "Own");
    await db.insert(workspaceMembers).values({ workspaceId: team.id, userId: member.id });

    expect(await ensureActiveWorkspace(member.id)).toBe(team.id);
  });

  it("moves someone who was removed to their own workspace", async () => {
    const owner = await addUser();
    const team = await addWorkspace(owner.id);
    const removed = await addUser({ activeWorkspaceId: team.id });
    const own = await addWorkspace(removed.id, "Own");

    expect(await ensureActiveWorkspace(removed.id)).toBe(own.id);
    expect(await activeWorkspaceOf(removed.id)).toBe(own.id);
  });

  it("makes a workspace for someone who has none", async () => {
    const user = await addUser();
    const id = await ensureActiveWorkspace(user.id);
    expect(await activeWorkspaceOf(user.id)).toBe(id);
    expect(await isWorkspaceMember(id ?? "", user.id)).toBe(true);
    expect(await ensureActiveWorkspace(user.id)).toBe(id);
  });

  it("returns null for a user who does not exist", async () => {
    expect(await ensureActiveWorkspace("nobody")).toBeNull();
  });
});
