import { beforeEach, describe, expect, it } from 'vitest'

import {
  activatePaidOrder,
  cancelSubscriptionAtPeriodEnd,
  expireSubscriptions,
  getUserSubscription,
  upsertSubscription,
} from './subscriptions.queries.server.ts'
import { addUser, emptyDatabase } from './test-records.ts'

beforeEach(emptyDatabase)

const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)

describe('subscriptions', () => {
  it('keeps one subscription for each user', async () => {
    const user = await addUser()
    const first = await upsertSubscription({ userId: user.id, plan: 'pro', status: 'active' })
    const second = await upsertSubscription({ userId: user.id, plan: 'business', status: 'active' })
    expect(second.id).toBe(first.id)
    expect(await getUserSubscription(user.id)).toMatchObject({ plan: 'business' })
  })

  it('gives 30 days for an order once, and adds the next month to the end', async () => {
    const user = await addUser()
    const order = { userId: user.id, plan: 'pro' as const, transactionId: 't' }
    const daysLeft = async () => {
      const end = (await getUserSubscription(user.id))?.currentPeriodEnd?.getTime() ?? 0
      return Math.round((end - Date.now()) / (24 * 60 * 60 * 1000))
    }

    await activatePaidOrder({ ...order, orderId: 'first' })
    await activatePaidOrder({ ...order, orderId: 'first' })
    expect(await daysLeft()).toBe(30)

    await activatePaidOrder({ ...order, orderId: 'second' })
    await activatePaidOrder({ ...order, orderId: 'first' })
    expect(await daysLeft()).toBe(60)
  })

  it('ends only the paid periods that are over', async () => {
    const [active, cancelling, current] = [await addUser(), await addUser(), await addUser()]
    await upsertSubscription({ userId: active.id, plan: 'pro', status: 'active', currentPeriodEnd: yesterday })
    await upsertSubscription({ userId: cancelling.id, plan: 'pro', status: 'cancelling', currentPeriodEnd: yesterday })
    await upsertSubscription({ userId: current.id, plan: 'pro', status: 'active', currentPeriodEnd: tomorrow })
    await expireSubscriptions()

    expect(await getUserSubscription(active.id)).toMatchObject({ plan: 'free', status: 'expired' })
    expect(await getUserSubscription(cancelling.id)).toMatchObject({ plan: 'free', status: 'expired' })
    expect(await getUserSubscription(current.id)).toMatchObject({ plan: 'pro', status: 'active' })
  })

  it('keeps the plan until the end of the period after a cancellation', async () => {
    const user = await addUser()
    expect(await cancelSubscriptionAtPeriodEnd(user.id)).toBeNull()
    await upsertSubscription({ userId: user.id, plan: 'pro', status: 'active', currentPeriodEnd: tomorrow })
    expect(await cancelSubscriptionAtPeriodEnd(user.id)).toMatchObject({ plan: 'pro', status: 'cancelling' })
    expect(await cancelSubscriptionAtPeriodEnd(user.id)).toBeNull()
  })
})
