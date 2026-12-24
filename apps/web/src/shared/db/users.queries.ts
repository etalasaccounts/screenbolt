import { eq } from "drizzle-orm";
import { db } from "./client";
import { users } from "./schema";
import type { User } from "./schema";

/**
 * Find a user by their ID.
 *
 * @param userId - The user ID to search for
 * @returns The user if found, null otherwise
 */
export async function findUserById(userId: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });
  return user ?? null;
}
