import { beforeEach, describe, expect, it } from "vitest";

import { addUser, addVideo, addWorkspace, emptyDatabase } from "#/shared/db/test-records";
import { countUserVideos } from "./quota.queries.server";

beforeEach(emptyDatabase);

describe("countUserVideos", () => {
  it("counts the videos of a user in every workspace, and no others", async () => {
    const user = await addUser();
    const other = await addUser();
    const [first, second] = [await addWorkspace(user.id), await addWorkspace(other.id)];
    await addVideo(user.id, first.id);
    await addVideo(user.id, second.id);
    await addVideo(other.id, second.id);

    expect(await countUserVideos(user.id)).toBe(2);
    expect(await countUserVideos("nobody")).toBe(0);
  });
});
