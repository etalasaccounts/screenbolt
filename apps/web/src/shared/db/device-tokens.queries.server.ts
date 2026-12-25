import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { db } from './client.ts'
import { deviceTokens } from './schema.ts'

export const PAIRING_TTL_MS = 10 * 60 * 1000 // 10 minutes

/** Generate an opaque bearer token for a paired device. */
function generateDeviceToken(): string {
  return `sbt_${randomBytes(32).toString('base64url')}`
}

/** Generate the pairing code the extension registers locally. */
export function generatePairingCode(): string {
  return randomUUID()
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

/** Mint + persist a device token scoped to a user + workspace. */
export async function createDeviceToken(userId: string, workspaceId: string, label?: string) {
  const token = generateDeviceToken()
  const [row] = await db
    .insert(deviceTokens)
    .values({
      userId,
      workspaceId,
      tokenHash: sha256(token),
      label: label ?? 'Chrome extension',
    })
    .returning()
  return { token, row }
}

const MAX_DEVICES = 100

export async function listDeviceTokens(userId: string) {
  return db.query.deviceTokens.findMany({
    where: eq(deviceTokens.userId, userId),
    orderBy: (tokens, { desc }) => [desc(tokens.createdAt)],
    limit: MAX_DEVICES,
  })
}

export async function revokeDeviceToken(id: string, userId: string) {
  const rows = await db
    .update(deviceTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(deviceTokens.id, id), eq(deviceTokens.userId, userId)))
    .returning()
  return rows.length > 0 ? rows[0] : null
}

/** Resolve a bearer token to its device-token row (if valid and unrevoked). */
export async function findValidDeviceToken(token: string) {
  const [row] = await db
    .select()
    .from(deviceTokens)
    .where(eq(deviceTokens.tokenHash, sha256(token)))
    .limit(1)

  if (!row || row.revokedAt) return null
  return row
}

/** The caller has checked that the user is a member of the workspace. */
export async function moveDeviceToken(token: string, userId: string, workspaceId: string): Promise<boolean> {
  const rows = await db
    .update(deviceTokens)
    .set({ workspaceId })
    .where(and(eq(deviceTokens.tokenHash, sha256(token)), eq(deviceTokens.userId, userId)))
    .returning({ id: deviceTokens.id })
  return rows.length > 0
}

export async function touchDeviceToken(id: string) {
  await db.update(deviceTokens).set({ lastUsedAt: new Date() }).where(eq(deviceTokens.id, id))
}
