/** Queries for user accounts: lookup, creation and profile updates. */

import { eq } from 'drizzle-orm'
import { db } from '#/shared/db/client.ts'
import { firstRow } from '#/shared/db/first-row.ts'
import type { User } from '#/shared/db/schema.ts'
import { users, workspaceMembers, workspaces } from '#/shared/db/schema.ts'

/**
 * Find a user by email address.
 *
 * @param email - The email to search for (will be normalized to lowercase)
 * @returns The user if found, null otherwise
 */
export async function findUserByEmail(email: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase()),
  })
  return user ?? null
}

/**
 * Create a new user with a password.
 *
 * @param email - The user's email (will be normalized to lowercase)
 * @param hashedPassword - The password hash (should be hashed before calling)
 * @param name - The user's display name
 * @returns The created user object
 */
export async function createUserWithPassword(
  email: string,
  hashedPassword: string,
  name: string,
): Promise<User & { email: string }> {
  const user = firstRow(
    await db
      .insert(users)
      .values({
        name: name.trim(),
        email: email.toLowerCase(),
        password: hashedPassword,
      })
      .returning(),
  )

  // The email column is nullable for OAuth accounts, but this insert always
  // writes one, so the returned row is guaranteed to carry it.
  return user as User & { email: string }
}

/**
 * Update user profile information.
 */
export async function updateUserProfile(
  userId: string,
  data: { name?: string; email?: string; avatarUrl?: string | null },
): Promise<User> {
  const updateData: Record<string, unknown> = {}
  if (data.name !== undefined) updateData.name = data.name.trim()
  if (data.email !== undefined) updateData.email = data.email.toLowerCase()
  if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl

  const user = firstRow(await db.update(users).set(updateData).where(eq(users.id, userId)).returning())

  return user
}

/**
 * Get a user by ID with profile and token fields.
 * Does NOT provision a workspace if missing — that's the caller's job.
 *
 * @param userId - The user ID
 * @returns User object with selected fields, or null if not found
 */
export async function getUserById(userId: string): Promise<{
  id: string
  name: string | null
  email: string | null
  image: string | null
  avatarUrl: string | null
  activeWorkspaceId: string | null
  createdAt: Date
  password: string | null
  googleAccessToken: string | null
  googleRefreshToken: string | null
  googleTokenExpiry: Date | null
  dropboxAccessToken: string | null
  dropboxRefreshToken: string | null
  dropboxTokenExpiry: Date | null
  updatedAt: Date
} | null> {
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      avatarUrl: users.avatarUrl,
      activeWorkspaceId: users.activeWorkspaceId,
      createdAt: users.createdAt,
      password: users.password,
      googleAccessToken: users.googleAccessToken,
      googleRefreshToken: users.googleRefreshToken,
      googleTokenExpiry: users.googleTokenExpiry,
      dropboxAccessToken: users.dropboxAccessToken,
      dropboxRefreshToken: users.dropboxRefreshToken,
      dropboxTokenExpiry: users.dropboxTokenExpiry,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  return user ?? null
}

/**
 * Get a user by email address for authentication purposes.
 *
 * @param email - The email to search for (will be normalized to lowercase)
 * @returns User object, or null if not found
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1)

  return user ?? null
}

/**
 * Create a user with password and provision a "Personal" workspace in one transaction.
 * Returns the created user with the assigned activeWorkspaceId.
 *
 * @param email - The user's email (will be normalized to lowercase)
 * @param hashedPassword - The password hash (should be hashed before calling)
 * @param name - The user's display name
 * @returns User fields with activeWorkspaceId set
 */
export async function createUserWithWorkspace(
  email: string,
  hashedPassword: string,
  name: string,
): Promise<{ id: string; name: string | null; email: string | null; activeWorkspaceId: string }> {
  const result = await db.transaction(async (tx) => {
    const user = firstRow(
      await tx
        .insert(users)
        .values({
          name: name.trim(),
          email: email.toLowerCase(),
          password: hashedPassword,
        })
        .returning({ id: users.id, name: users.name, email: users.email }),
    )

    const workspace = firstRow(
      await tx.insert(workspaces).values({ name: 'Personal', userId: user.id }).returning({ id: workspaces.id }),
    )

    await tx.insert(workspaceMembers).values({ workspaceId: workspace.id, userId: user.id, role: 'owner' })

    await tx.update(users).set({ activeWorkspaceId: workspace.id }).where(eq(users.id, user.id))

    return { ...user, activeWorkspaceId: workspace.id }
  })

  return result
}

export async function updateUserPassword(userId: string, hashedPassword: string): Promise<void> {
  await db.update(users).set({ password: hashedPassword }).where(eq(users.id, userId))
}
