import { and, eq, gt, lt } from 'drizzle-orm'

import { db } from './client.ts'
import { verificationTokens } from './schema.ts'

/**
 * Counts attempts, to stop someone who tries too often. They live in the table
 * that Auth.js has for short-lived tokens. It holds rows that expire, and the
 * login methods of this app do not use it. `subject` is what the attempts are
 * for, such as "pin:<video id>".
 */

/** Saves an attempt and returns the visitor of every attempt that still counts, this one included. */
export async function addAttempt(
  subject: string,
  visitor: string,
  attemptId: string,
  expires: Date,
): Promise<string[]> {
  const now = new Date()
  await db
    .delete(verificationTokens)
    .where(and(eq(verificationTokens.identifier, subject), lt(verificationTokens.expires, now)))
  await db.insert(verificationTokens).values({ identifier: subject, token: `${visitor}:${attemptId}`, expires })

  const rows = await db
    .select({ token: verificationTokens.token })
    .from(verificationTokens)
    .where(and(eq(verificationTokens.identifier, subject), gt(verificationTokens.expires, now)))
  return rows.map(({ token }) => token.slice(0, token.lastIndexOf(':')))
}

export async function removeAttempt(subject: string, visitor: string, attemptId: string): Promise<void> {
  await db
    .delete(verificationTokens)
    .where(and(eq(verificationTokens.identifier, subject), eq(verificationTokens.token, `${visitor}:${attemptId}`)))
}
