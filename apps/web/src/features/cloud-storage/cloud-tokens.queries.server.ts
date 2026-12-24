/** Queries for the Google Drive and Dropbox tokens stored on a user. */

import { eq } from "drizzle-orm";
import { db } from "#/shared/db/client";
import { users } from "#/shared/db/schema";

/**
 * Get a user's Google access token.
 *
 * @param userId - The user ID
 * @returns Google access token, or null if not connected
 */
export async function getGoogleAccessToken(userId: string): Promise<string | null> {
  const [result] = await db
    .select({ token: users.googleAccessToken })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return result?.token ?? null;
}

/**
 * Get a user's Dropbox access token.
 *
 * @param userId - The user ID
 * @returns Dropbox access token, or null if not connected
 */
export async function getDropboxAccessToken(userId: string): Promise<string | null> {
  const [result] = await db
    .select({ token: users.dropboxAccessToken })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return result?.token ?? null;
}

/**
 * Get a user's Google OAuth tokens for refresh/upload operations.
 * Returns the stored access token, refresh token, and expiry date.
 *
 * @param userId - The user ID
 * @returns Object with accessToken, refreshToken, and expiry, or null if not found
 */
export async function getGoogleTokens(
  userId: string,
): Promise<{ accessToken: string | null; refreshToken: string | null; expiry: Date | null } | null> {
  const [user] = await db
    .select({
      accessToken: users.googleAccessToken,
      refreshToken: users.googleRefreshToken,
      expiry: users.googleTokenExpiry,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return user ?? null;
}

/**
 * Save refreshed Google OAuth tokens for a user.
 * Updates the access token and expiry date.
 *
 * @param userId - The user ID
 * @param tokens - Object with accessToken and expiresIn (seconds)
 */
export async function saveGoogleTokens(
  userId: string,
  tokens: { accessToken: string; expiresIn: number },
): Promise<void> {
  await db
    .update(users)
    .set({
      googleAccessToken: tokens.accessToken,
      googleTokenExpiry: new Date(Date.now() + tokens.expiresIn * 1000),
    })
    .where(eq(users.id, userId));
}

/**
 * Get a user's Dropbox OAuth tokens for refresh/upload operations.
 * Returns the stored access token, refresh token, and expiry date.
 *
 * @param userId - The user ID
 * @returns Object with accessToken, refreshToken, and expiry, or null if not found
 */
export async function getDropboxTokens(
  userId: string,
): Promise<{ accessToken: string | null; refreshToken: string | null; expiry: Date | null } | null> {
  const [user] = await db
    .select({
      accessToken: users.dropboxAccessToken,
      refreshToken: users.dropboxRefreshToken,
      expiry: users.dropboxTokenExpiry,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return user ?? null;
}

/**
 * Save refreshed Dropbox OAuth tokens for a user.
 * Updates the access token and expiry date.
 *
 * @param userId - The user ID
 * @param tokens - Object with accessToken and expiresIn (seconds)
 */
export async function saveDropboxTokens(
  userId: string,
  tokens: { accessToken: string; expiresIn: number },
): Promise<void> {
  await db
    .update(users)
    .set({
      dropboxAccessToken: tokens.accessToken,
      dropboxTokenExpiry: new Date(Date.now() + tokens.expiresIn * 1000),
    })
    .where(eq(users.id, userId));
}

/**
 * Update user's Google OAuth tokens.
 *
 * When refreshToken is null, the googleRefreshToken column is not updated,
 * preserving any previously stored value. This matches the original semantics
 * where Drizzle skips undefined values in .set(), allowing reconnect without
 * destroying the stored refresh token.
 */
export async function updateGoogleTokens(
  userId: string,
  accessToken: string,
  refreshToken: string | null,
  expiresIn?: number,
): Promise<void> {
  const updateData: Record<string, unknown> = {
    googleAccessToken: accessToken,
  };
  if (refreshToken !== null) {
    updateData.googleRefreshToken = refreshToken;
  }
  if (expiresIn) {
    updateData.googleTokenExpiry = new Date(Date.now() + expiresIn * 1000);
  }
  updateData.updatedAt = new Date();

  await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, userId));
}

/**
 * Clear user's Google OAuth tokens (disconnect).
 */
export async function clearGoogleTokens(userId: string): Promise<void> {
  await db
    .update(users)
    .set({
      googleAccessToken: null,
      googleRefreshToken: null,
      googleTokenExpiry: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}

/**
 * Update user's Dropbox OAuth tokens.
 *
 * When refreshToken is null, the dropboxRefreshToken column is not updated,
 * preserving any previously stored value. This allows reconnect without
 * destroying the stored refresh token.
 */
export async function updateDropboxTokens(
  userId: string,
  accessToken: string,
  refreshToken?: string | null,
  expiresIn?: number,
): Promise<void> {
  const updateData: Record<string, unknown> = {
    dropboxAccessToken: accessToken,
  };
  if (refreshToken !== undefined && refreshToken !== null) {
    updateData.dropboxRefreshToken = refreshToken;
  }
  if (expiresIn) {
    updateData.dropboxTokenExpiry = new Date(Date.now() + expiresIn * 1000);
  }
  updateData.updatedAt = new Date();

  await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, userId));
}

/**
 * Clear user's Dropbox OAuth tokens (disconnect).
 */
export async function clearDropboxTokens(userId: string): Promise<void> {
  await db
    .update(users)
    .set({
      dropboxAccessToken: null,
      dropboxRefreshToken: null,
      dropboxTokenExpiry: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}
