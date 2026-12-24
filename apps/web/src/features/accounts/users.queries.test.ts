import { beforeEach, describe, expect, it } from "vitest";

import { isWorkspaceMember } from "#/shared/db/active-workspace.queries.server";
import { addUser, emptyDatabase } from "#/shared/db/test-records";
import { findUserById } from "#/shared/db/users.queries.server";
import { createUserWithPassword, createUserWithWorkspace, findUserByEmail, getUserByEmail, getUserById, updateUserProfile } from "./users.queries.server";

beforeEach(emptyDatabase);

describe("accounts", () => {
  it("finds an account whatever the case of the email", async () => {
    const user = await createUserWithPassword("Dana@Example.test", "hash", "  Dana ");
    expect(user).toMatchObject({ email: "dana@example.test", name: "Dana" });

    expect((await findUserByEmail("DANA@example.test"))?.id).toBe(user.id);
    expect((await getUserByEmail("DANA@example.test"))?.id).toBe(user.id);
  });

  it("refuses a second account with the same email", async () => {
    await createUserWithPassword("dana@example.test", "hash", "Dana");
    await expect(createUserWithPassword("DANA@example.test", "hash", "Other")).rejects.toThrow();
  });

  it("returns null for an account that does not exist", async () => {
    expect(await findUserByEmail("nobody@example.test")).toBeNull();
    expect(await getUserByEmail("nobody@example.test")).toBeNull();
    expect(await getUserById("nobody")).toBeNull();
    expect(await findUserById("nobody")).toBeNull();
  });

  it("gives a new account its own active workspace", async () => {
    const user = await createUserWithWorkspace("dana@example.test", "hash", "Dana");
    expect((await getUserById(user.id))?.activeWorkspaceId).toBe(user.activeWorkspaceId);
    expect(await isWorkspaceMember(user.activeWorkspaceId, user.id)).toBe(true);
  });

  it("creates nothing when the email is taken", async () => {
    await createUserWithWorkspace("dana@example.test", "hash", "Dana");
    await expect(createUserWithWorkspace("dana@example.test", "hash", "Dana")).rejects.toThrow();
  });

  it("changes only the fields that it gets, and only for that account", async () => {
    const dana = await addUser({ email: "dana@example.test" });
    const other = await addUser({ name: "Sam", email: "sam@example.test" });
    await updateUserProfile(dana.id, { name: " Dana Lee " });

    expect(await findUserById(dana.id)).toMatchObject({ name: "Dana Lee", email: "dana@example.test" });
    expect(await findUserById(other.id)).toMatchObject({ name: "Sam" });
  });
});
