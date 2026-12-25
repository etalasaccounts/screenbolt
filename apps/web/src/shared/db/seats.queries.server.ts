/**
 * Who a Premium plan covers: its owner, and everyone in a workspace of that owner. Billing and workspaces both ask.
 */
import { and, countDistinct, eq, gt, isNull, ne, or } from 'drizzle-orm'

import { db } from './client.ts'
import { subscriptions, users, workspaceMembers, workspaces } from './schema.ts'

type Connection = Pick<typeof db, 'select'>

export interface Seats {
  /** Whether the owner has a Premium plan that runs. */
  hasPremium: boolean
  /** How many people are paid for. */
  seats: number
  /** How many people there are in the workspaces of the owner. Someone in two of them counts once. */
  people: number
}

function runningPremium() {
  return and(
    eq(subscriptions.plan, 'premium'),
    or(eq(subscriptions.status, 'active'), eq(subscriptions.status, 'cancelling')),
    or(isNull(subscriptions.currentPeriodEnd), gt(subscriptions.currentPeriodEnd, new Date())),
  )
}

/** Inside a transaction, pass it with `isLocked`, so that two people cannot take the last seat together. */
export async function getSeats(ownerId: string, connection: Connection = db, isLocked = false): Promise<Seats> {
  const plan = connection
    .select({ seats: subscriptions.seats })
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, ownerId), runningPremium()))
  const [business] = await (isLocked ? plan.for('update') : plan)
  const [row] = await connection
    .select({ people: countDistinct(workspaceMembers.userId) })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(eq(workspaces.userId, ownerId))
  return { hasPremium: !!business, seats: business?.seats ?? 1, people: Math.max(row?.people ?? 0, 1) }
}

/** The workspace through which someone else's Premium plan covers this person. */
export async function getPremiumOfTeam(
  userId: string,
): Promise<{ ownerName: string | null; workspaceName: string } | null> {
  const [team] = await db
    .select({ ownerName: users.name, workspaceName: workspaces.name })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .innerJoin(users, eq(users.id, workspaces.userId))
    .innerJoin(subscriptions, eq(subscriptions.userId, workspaces.userId))
    .where(and(eq(workspaceMembers.userId, userId), ne(workspaces.userId, userId), runningPremium()))
    .limit(1)
  return team ?? null
}
