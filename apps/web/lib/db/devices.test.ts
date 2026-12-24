import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { expect, it, vi } from "vitest";

const where = vi.hoisted(() => vi.fn(() => ({ returning: () => Promise.resolve([]) })));
vi.mock("@/lib/db", () => ({ db: { update: () => ({ set: () => ({ where }) }) } }));

import { revokeDeviceToken } from "./devices";

it("revokes a device only when it belongs to the user", async () => {
  expect(await revokeDeviceToken("device-1", "user-1")).toBeNull();

  const [condition] = where.mock.calls[0] as unknown as [SQL];
  const { sql, params } = new PgDialect().sqlToQuery(condition);
  expect(sql).toContain('"user_id" = ');
  expect(params).toEqual(["device-1", "user-1"]);
});
