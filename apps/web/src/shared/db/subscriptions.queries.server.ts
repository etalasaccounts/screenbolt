import { and, eq, gt, lt, or } from 'drizzle-orm'
import { db } from './client.ts'
import { firstRow } from './first-row.ts'
import type { Order, Subscription } from './schema.ts'
import { orders, paidOrders, subscriptions } from './schema.ts'

export type UpsertSubscriptionData = {
  userId: string
  plan: 'free' | 'pro' | 'business'
  status: 'active' | 'cancelling' | 'expired' | 'cancelled'
  seats?: number
  midtransOrderId?: string | null
  midtransTransactionId?: string | null
  currentPeriodStart?: Date | null
  currentPeriodEnd?: Date | null
}

export async function getUserSubscription(userId: string): Promise<Subscription | null> {
  return (
    (await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId),
    })) ?? null
  )
}

export async function upsertSubscription(data: UpsertSubscriptionData): Promise<Subscription> {
  const existing = await getUserSubscription(data.userId)
  if (existing) {
    const row = firstRow(
      await db
        .update(subscriptions)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(subscriptions.userId, data.userId))
        .returning(),
    )
    return row
  }
  const row = firstRow(
    await db
      .insert(subscriptions)
      .values({ ...data })
      .returning(),
  )
  return row
}

export async function expireSubscriptions(): Promise<void> {
  await db
    .update(subscriptions)
    .set({ status: 'expired', plan: 'free', updatedAt: new Date() })
    .where(
      and(
        or(eq(subscriptions.status, 'active'), eq(subscriptions.status, 'cancelling')),
        lt(subscriptions.currentPeriodEnd, new Date()),
      ),
    )
}

export async function cancelSubscriptionAtPeriodEnd(userId: string): Promise<Subscription | null> {
  const existing = await getUserSubscription(userId)
  if (existing?.status !== 'active') return null
  const [row] = await db
    .update(subscriptions)
    .set({ status: 'cancelling', updatedAt: new Date() })
    .where(eq(subscriptions.userId, userId))
    .returning()
  return row ?? null
}

export async function keepSubscription(userId: string): Promise<Subscription | null> {
  const [row] = await db
    .update(subscriptions)
    .set({ status: 'active', updatedAt: new Date() })
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.status, 'cancelling'),
        gt(subscriptions.currentPeriodEnd, new Date()),
      ),
    )
    .returning()
  return row ?? null
}

export async function addOrder(order: Omit<Order, 'createdAt'>): Promise<void> {
  await db.insert(orders).values(order)
}

export async function getOrder(id: string): Promise<Order | null> {
  return (await db.query.orders.findFirst({ where: eq(orders.id, id) })) ?? null
}

const PAID_PERIOD_MS = 30 * 24 * 60 * 60 * 1000

/**
 * Starts the 30 days that an order paid for. Another month of the same plan starts when
 * the current one ends. The payment provider can report an order more than once, and the
 * browser reports it too, so an order counts only the first time.
 *
 * An order that adds people leaves the end of the month as it is. If that month ended before
 * the payment came through, the order starts a new one, so that nobody pays for nothing.
 */
export async function activatePaidOrder(
  order: { orderId: string; transactionId: string } & Pick<Order, 'userId' | 'plan' | 'seats' | 'isAdding'>,
): Promise<void> {
  await db.transaction(async (tx) => {
    const claimed = await tx.insert(paidOrders).values({ orderId: order.orderId }).onConflictDoNothing().returning()
    if (claimed.length === 0) return

    const [current] = await tx.select().from(subscriptions).where(eq(subscriptions.userId, order.userId)).for('update')
    const now = new Date()
    const paidUntil = current?.plan === order.plan ? current.currentPeriodEnd : null
    const running = current && paidUntil && paidUntil > now ? { seats: current.seats, end: paidUntil } : null
    if (order.isAdding && running) {
      await tx
        .update(subscriptions)
        .set({ seats: running.seats + order.seats, updatedAt: now })
        .where(eq(subscriptions.userId, order.userId))
      return
    }

    const start = running?.end ?? now
    const values = {
      userId: order.userId,
      plan: order.plan,
      status: 'active' as const,
      // People can join between the order and the payment.
      seats: Math.max(order.seats, running?.seats ?? 1),
      midtransOrderId: order.orderId,
      midtransTransactionId: order.transactionId,
      currentPeriodStart: now,
      currentPeriodEnd: new Date(start.getTime() + PAID_PERIOD_MS),
      updatedAt: now,
    }
    await tx.insert(subscriptions).values(values).onConflictDoUpdate({ target: subscriptions.userId, set: values })
  })
}
