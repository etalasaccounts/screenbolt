import { beforeEach, describe, expect, it } from "vitest";

import { addUser, emptyDatabase } from "#/shared/db/test-records";
import * as tokens from "./cloud-tokens.queries.server";

beforeEach(emptyDatabase);

const providers = [
  {
    name: "Google Drive",
    connect: tokens.updateGoogleTokens,
    refresh: tokens.saveGoogleTokens,
    disconnect: tokens.clearGoogleTokens,
    read: tokens.getGoogleTokens,
    readAccessToken: tokens.getGoogleAccessToken,
  },
  {
    name: "Dropbox",
    connect: tokens.updateDropboxTokens,
    refresh: tokens.saveDropboxTokens,
    disconnect: tokens.clearDropboxTokens,
    read: tokens.getDropboxTokens,
    readAccessToken: tokens.getDropboxAccessToken,
  },
];

describe.each(providers)("$name tokens", ({ connect, refresh, disconnect, read, readAccessToken }) => {
  it("keeps the refresh token when a new connection brings none", async () => {
    const user = await addUser();
    await connect(user.id, "access-1", "refresh-1", 3600);
    await connect(user.id, "access-2", null, 3600);
    expect(await read(user.id)).toMatchObject({ accessToken: "access-2", refreshToken: "refresh-1" });
  });

  it("saves a refreshed token with the time that it expires", async () => {
    const user = await addUser();
    await connect(user.id, "access-1", "refresh-1");
    const before = Date.now();
    await refresh(user.id, { accessToken: "access-2", expiresIn: 3600 });

    const saved = await read(user.id);
    expect(saved).toMatchObject({ accessToken: "access-2", refreshToken: "refresh-1" });
    expect(saved?.expiry?.getTime()).toBeGreaterThanOrEqual(before + 3600 * 1000);
    expect(saved?.expiry?.getTime()).toBeLessThanOrEqual(Date.now() + 3600 * 1000);
  });

  it("removes every token of that user, and of nobody else", async () => {
    const user = await addUser();
    const other = await addUser();
    await connect(user.id, "access-1", "refresh-1", 3600);
    await connect(other.id, "access-2", "refresh-2", 3600);
    await disconnect(user.id);

    expect(await read(user.id)).toEqual({ accessToken: null, refreshToken: null, expiry: null });
    expect(await readAccessToken(user.id)).toBeNull();
    expect(await readAccessToken(other.id)).toBe("access-2");
  });

  it("returns null for a user who does not exist", async () => {
    expect(await read("nobody")).toBeNull();
    expect(await readAccessToken("nobody")).toBeNull();
  });
});
