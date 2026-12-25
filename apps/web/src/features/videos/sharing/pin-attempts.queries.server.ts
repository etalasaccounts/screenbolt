import { and, eq, gt, lt } from 'drizzle-orm'

import { db } from '#/shared/db/client'
import { verificationTokens } from '#/shared/db/schema'

/**
 * Wrong PINs live in the table that Auth.js has for short-lived tokens. It holds
 * rows that expire, and the login methods of this app do not use it.
 */
const identifierOf = (videoId: string) => `pin:${videoId}`

/** Saves an attempt and returns the visitor of every attempt that still counts, this one included. */
export async function addPinAttempt(
  videoId: string,
  visitor: string,
  attemptId: string,
  expires: Date,
): Promise<string[]> {
  const identifier = identifierOf(videoId)
  const now = new Date()
  await db
    .delete(verificationTokens)
    .where(and(eq(verificationTokens.identifier, identifier), lt(verificationTokens.expires, now)))
  await db.insert(verificationTokens).values({ identifier, token: `${visitor}:${attemptId}`, expires })

  const rows = await db
    .select({ token: verificationTokens.token })
    .from(verificationTokens)
    .where(and(eq(verificationTokens.identifier, identifier), gt(verificationTokens.expires, now)))
  return rows.map(({ token }) => token.slice(0, token.lastIndexOf(':')))
}

export async function removePinAttempt(videoId: string, visitor: string, attemptId: string): Promise<void> {
  await db
    .delete(verificationTokens)
    .where(
      and(
        eq(verificationTokens.identifier, identifierOf(videoId)),
        eq(verificationTokens.token, `${visitor}:${attemptId}`),
      ),
    )
}
