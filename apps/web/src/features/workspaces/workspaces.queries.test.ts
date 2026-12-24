import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { db } from "#/shared/db/client";
import { workspaceInvites } from "#/shared/db/schema";
import { addUser, addVideo, addWorkspace, emptyDatabase } from "#/shared/db/test-records";
import { findUserById } from "#/shared/db/users.queries.server";
import { createInvite, findActiveInvite, getInviteByToken } from "./workspace-invites.queries.server";
import { addWorkspaceMember, getWorkspaceMemberRole, isWorkspaceMember, listWorkspaceMembers, removeWorkspaceMember } from "./workspace-members.queries.server";
import { createWorkspace, getWorkspace, getWorkspacesForUser, renameWorkspace, setActiveWorkspace } from "./workspaces.queries.server";

beforeEach(emptyDatabase);

describe("workspaces", () => {
  it("makes the creator the owner", async () => {
    const user = await addUser();
    const workspace = await createWorkspace(user.id, "  ");
    expect(workspace.name).toBe("Untitled workspace");
    expect(await getWorkspaceMemberRole(workspace.id, user.id)).toBe("owner");
  });

  it("lists only the workspaces of a member, with their videos and members", async () => {
    const user = await addUser();
    const other = await addUser();
    const own = await addWorkspace(user.id);
    await addWorkspace(other.id);
    await addVideo(user.id, own.id);

    const list = await getWorkspacesForUser(user.id);
    expect(list.map(({ id, videos, members }) => [id, videos.length, members.length])).toEqual([[own.id, 1, 1]]);
    expect(await getWorkspacesForUser("nobody")).toEqual([]);
  });

  it("activates a workspace only for its members", async () => {
    const owner = await addUser();
    const outsider = await addUser();
    const workspace = await addWorkspace(owner.id);
    expect(await setActiveWorkspace(outsider.id, workspace.id)).toBeNull();
    expect((await findUserById(outsider.id))?.activeWorkspaceId).toBeNull();
    expect(await setActiveWorkspace(owner.id, workspace.id)).toEqual({ id: workspace.id });
    expect((await findUserById(owner.id))?.activeWorkspaceId).toBe(workspace.id);
  });

  it("renames a workspace that exists", async () => {
    const workspace = await addWorkspace((await addUser()).id);
    expect(await renameWorkspace(workspace.id, "Design")).toMatchObject({ name: "Design" });
    expect(await getWorkspace(workspace.id)).toMatchObject({ name: "Design" });
    expect(await renameWorkspace("unknown", "Design")).toBeNull();
    expect(await getWorkspace("unknown")).toBeNull();
  });
});

describe("workspace members", () => {
  it("keeps the role of someone who joins again", async () => {
    const owner = await addUser();
    const workspace = await addWorkspace(owner.id);
    await addWorkspaceMember(workspace.id, owner.id, "member");
    expect(await getWorkspaceMemberRole(workspace.id, owner.id)).toBe("owner");
    expect(await listWorkspaceMembers(workspace.id)).toHaveLength(1);
  });

  it("removes a member from one workspace only", async () => {
    const owner = await addUser();
    const member = await addUser();
    const [first, second] = [await addWorkspace(owner.id), await addWorkspace(owner.id)];
    await addWorkspaceMember(first.id, member.id, "member");
    await addWorkspaceMember(second.id, member.id, "member");
    await removeWorkspaceMember(first.id, member.id);

    expect(await isWorkspaceMember(first.id, member.id)).toBe(false);
    expect(await getWorkspaceMemberRole(first.id, member.id)).toBeNull();
    expect(await isWorkspaceMember(second.id, member.id)).toBe(true);
    expect(await isWorkspaceMember(first.id, owner.id)).toBe(true);
  });
});

describe("workspace invites", () => {
  it("finds an invite by its token", async () => {
    const owner = await addUser();
    const workspace = await addWorkspace(owner.id);
    const invite = await createInvite(workspace.id, owner.id);
    expect(invite.token).toMatch(/^[\w-]{32}$/);
    expect(invite.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect((await getInviteByToken(invite.token))?.id).toBe(invite.id);
    expect(await getInviteByToken("unknown")).toBeNull();
  });

  it("does not offer an invite that expired, was revoked or is for another workspace", async () => {
    const owner = await addUser();
    const [workspace, other] = [await addWorkspace(owner.id), await addWorkspace(owner.id)];
    const invite = await createInvite(workspace.id, owner.id);
    const change = (values: Partial<typeof workspaceInvites.$inferInsert>) =>
      db.update(workspaceInvites).set(values).where(eq(workspaceInvites.id, invite.id));

    expect((await findActiveInvite(workspace.id))?.id).toBe(invite.id);
    expect(await findActiveInvite(other.id)).toBeNull();
    await change({ status: "revoked" });
    expect(await findActiveInvite(workspace.id)).toBeNull();
    await change({ status: "active", expiresAt: new Date(Date.now() - 1000) });
    expect(await findActiveInvite(workspace.id)).toBeNull();
  });
});
