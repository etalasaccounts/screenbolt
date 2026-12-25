import { getSeats } from '#/shared/db/seats.queries.server.ts'
import {
  activatePaidOrder,
  addOrder,
  cancelSubscriptionAtPeriodEnd,
  expireSubscriptions,
  getOrder,
  getUserSubscription,
  keepSubscription,
  upsertSubscription,
} from '#/shared/db/subscriptions.queries.server.ts'
import { ValidationError } from '#/shared/http/errors.ts'
import { createSnapToken, getTransactionStatus, isSuccessfulTransaction, verifyWebhookSignature } from './midtrans.ts'
import { getCurrentPlan, getOwnPlan, getPlanLimits, getUserPlan, type PlanLimits } from './plans.ts'
import { priceToAdd, RUPIAH_PRICES } from './prices.ts'
import type { Purchase } from './purchase.ts'
import { countUserVideos } from './quota.queries.server.ts'

const PLAN_LABELS: Record<'pro' | 'business', string> = {
  pro: 'Screenbolt Pro',
  business: 'Screenbolt Business',
}

/** What an order buys. An order from before the orders table says it in its id, and is for one person. */
async function readOrder(orderId: string) {
  return (await getOrder(orderId)) ?? { ...parseOrderId(orderId), seats: 1, isAdding: false }
}

/** Reads our order id: sb-<plan>-<user id without hyphens>-<random>. */
function parseOrderId(orderId: string) {
  const [, plan, uid] = orderId.split('-')
  if (!plan || !uid) throw new Error('Unknown order id')
  return {
    plan: plan as 'pro' | 'business',
    userId: `${uid.slice(0, 8)}-${uid.slice(8, 12)}-${uid.slice(12, 16)}-${uid.slice(16, 20)}-${uid.slice(20)}`,
  }
}

export class BillingService {
  static getUserSubscription(userId: string): ReturnType<typeof getUserSubscription> {
    return getUserSubscription(userId)
  }

  /** The extension asks for this before it records. */
  static async getUserPlanWithLimits(
    userId: string,
  ): Promise<{ plan: 'free' | 'pro' | 'business'; limits: PlanLimits }> {
    const plan = await getUserPlan(userId)
    return { plan, limits: getPlanLimits(plan) }
  }

  /** How much of the plan is used. The app shows it on every page. */
  static async getUsage(userId: string) {
    const [{ plan, paidBy }, videoCount, subscription] = await Promise.all([
      getCurrentPlan(userId),
      countUserVideos(userId),
      getUserSubscription(userId),
    ])
    return {
      plan,
      paidBy,
      videoCount,
      maxVideos: getPlanLimits(plan).maxVideos,
      maxSeconds: getPlanLimits(plan).maxDurationSeconds,
      hasFullEditing: getPlanLimits(plan).fullEditing,
      endsAt: plan === 'free' || paidBy ? null : (subscription?.currentPeriodEnd?.toISOString() ?? null),
    }
  }

  /** How many people the Business plan of this person pays for, and how many there are. */
  static async getSeats(userId: string): Promise<{ seats: number; people: number }> {
    const { seats, people } = await getSeats(userId)
    return { seats, people }
  }

  /** The price, and the number of people that it is for. */
  private static async priceOf(userId: string, { plan, seats, isAdding }: Purchase) {
    if (plan === 'pro') {
      if (isAdding) throw new ValidationError('Only Business is for more than one person')
      return { seats: 1, amount: RUPIAH_PRICES.pro }
    }

    const [current, ownPlan, subscription] = await Promise.all([
      getSeats(userId),
      getOwnPlan(userId),
      getUserSubscription(userId),
    ])
    if (isAdding) {
      if (ownPlan !== 'business') throw new ValidationError('You are not on Business')
      // A plan that never ends was a gift, so its people cost a whole month.
      const endsAt = subscription?.currentPeriodEnd
      return { seats, amount: endsAt ? priceToAdd(seats, endsAt, new Date()) : seats * RUPIAH_PRICES.business }
    }
    // The next month is for the same people as this one.
    const monthSeats = ownPlan === 'business' ? Math.max(current.seats, current.people) : seats
    if (monthSeats < current.people) {
      throw new ValidationError(`There are ${current.people} people in your workspaces, so Business is for all of them`)
    }
    return { seats: monthSeats, amount: monthSeats * RUPIAH_PRICES.business }
  }

  static async createCheckoutToken(
    userId: string,
    userEmail: string,
    userName: string,
    purchase: Purchase,
  ): Promise<{ snapToken: string; redirectUrl: string; orderId: string }> {
    const { plan, isAdding } = purchase
    const { seats, amount } = await BillingService.priceOf(userId, purchase)
    const uid = userId.replace(/-/g, '') // 32 hex chars, no hyphens
    const rand = Math.random().toString(36).slice(2, 6)
    const orderId = `sb-${plan}-${uid}-${rand}` // max 49 chars (business)
    await addOrder({ id: orderId, userId, plan, seats, isAdding })
    const { token: snapToken, redirectUrl } = await createSnapToken({
      orderId,
      grossAmount: amount,
      customerName: userName,
      customerEmail: userEmail,
      planLabel:
        plan === 'pro' ? PLAN_LABELS.pro : `${PLAN_LABELS.business}, ${seats} ${seats === 1 ? 'person' : 'people'}`,
    })
    return { snapToken, redirectUrl, orderId }
  }

  /**
   * Process a Midtrans payment notification webhook.
   * Verifies signature, parses userId from orderId, and upserts subscription.
   * Returns false if signature is invalid.
   */
  static async handleWebhookNotification(payload: {
    order_id: string
    transaction_status: string
    status_code: string
    gross_amount: string
    signature_key: string
    transaction_id: string
    fraud_status?: string
  }): Promise<{ valid: boolean }> {
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serverKey) throw new Error('MIDTRANS_SERVER_KEY is not set')

    const { order_id, transaction_status, status_code, gross_amount, signature_key, transaction_id, fraud_status } =
      payload

    const expected = verifyWebhookSignature(order_id, status_code, gross_amount, serverKey)
    if (expected !== signature_key) return { valid: false }

    const { plan, userId, seats, isAdding } = await readOrder(order_id)

    if (isSuccessfulTransaction(transaction_status, fraud_status)) {
      await activatePaidOrder({
        plan,
        userId,
        seats,
        isAdding,
        orderId: order_id,
        transactionId: transaction_id,
      })
    } else if (transaction_status === 'expire' || transaction_status === 'cancel') {
      // An order that was never paid also expires. It must not end the plan that another order paid for.
      const existing = await getUserSubscription(userId)
      if (existing && existing.midtransOrderId !== order_id) return { valid: true }

      await upsertSubscription({
        userId,
        plan: 'free',
        status: 'cancelled',
        midtransOrderId: order_id,
        midtransTransactionId: transaction_id,
      })
    }

    return { valid: true }
  }

  /**
   * Verify a transaction by orderId via Midtrans status API and activate subscription if settled.
   * Used after SNAP onSuccess callback when webhook cannot reach localhost in dev.
   */
  static async verifyAndActivate(orderId: string): Promise<{ activated: boolean; status: string }> {
    const txn = await getTransactionStatus(orderId)
    const { transaction_status, transaction_id } = txn

    if (!isSuccessfulTransaction(transaction_status, txn.fraud_status)) {
      return { activated: false, status: transaction_status }
    }

    const { plan, userId, seats, isAdding } = await readOrder(orderId)

    await activatePaidOrder({ plan, userId, seats, isAdding, orderId, transactionId: transaction_id })
    return { activated: true, status: transaction_status }
  }

  static async cancelSubscription(userId: string): Promise<{ cancelled: boolean; periodEnd: string | null }> {
    const row = await cancelSubscriptionAtPeriodEnd(userId)
    if (!row) return { cancelled: false, periodEnd: null }
    return { cancelled: true, periodEnd: row.currentPeriodEnd?.toISOString() ?? null }
  }

  /** Takes back a cancellation while the plan still runs. Costs nothing, because a plan does not renew by itself. */
  static async keepSubscription(userId: string): Promise<{ kept: boolean }> {
    return { kept: (await keepSubscription(userId)) !== null }
  }

  static async runDailyExpiry(): Promise<void> {
    await expireSubscriptions()
  }
}
