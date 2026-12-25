import { beforeEach, describe, expect, it } from 'vitest'

import {
  activatePaidOrder,
  addOrder,
  cancelSubscriptionAtPeriodEnd,
  expireSubscriptions,
  getOrder,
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
    const first = await upsertSubscription({ userId: user.id, plan: 'premium', status: 'active' })
    const second = await upsertSubscription({ userId: user.id, plan: 'premium', status: 'active' })
    expect(second.id).toBe(first.id)
    expect(await getUserSubscription(user.id)).toMatchObject({ plan: 'premium' })
  })

  it('gives 30 days for an order once, and adds more time to the end', async () => {
    const user = await addUser()
    const order = { userId: user.id, seats: 1, months: 1, isAdding: false, transactionId: 't' }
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

    await activatePaidOrder({ ...order, orderId: 'year', months: 12 })
    expect(await daysLeft()).toBe(425)
  })

  it('adds people to the month that runs, and starts a month when it is over', async () => {
    const user = await addUser()
    const order = { userId: user.id, months: 1, transactionId: 't' }
    await activatePaidOrder({ ...order, orderId: 'month', seats: 3, isAdding: false })
    const before = await getUserSubscription(user.id)
    await activatePaidOrder({ ...order, orderId: 'more', seats: 2, isAdding: true })
    expect(await getUserSubscription(user.id)).toMatchObject({ seats: 5, currentPeriodEnd: before?.currentPeriodEnd })

    await upsertSubscription({ userId: user.id, plan: 'free', status: 'expired', currentPeriodEnd: yesterday })
    await activatePaidOrder({ ...order, orderId: 'late', seats: 2, isAdding: true })
    const after = await getUserSubscription(user.id)
    expect(after).toMatchObject({ plan: 'premium', status: 'active', seats: 2 })
    expect(after?.currentPeriodEnd?.getTime()).toBeGreaterThan(Date.now())
  })

  it('remembers what an order buys', async () => {
    const user = await addUser()
    await addOrder({ id: 'o', userId: user.id, seats: 4, months: 12, isAdding: false })
    expect(await getOrder('o')).toMatchObject({ userId: user.id, seats: 4, months: 12, isAdding: false })
    expect(await getOrder('unknown')).toBeNull()
  })

  it('ends only the paid periods that are over', async () => {
    const [active, cancelling, current] = [await addUser(), await addUser(), await addUser()]
    await upsertSubscription({ userId: active.id, plan: 'premium', status: 'active', currentPeriodEnd: yesterday })
    await upsertSubscription({
      userId: cancelling.id,
      plan: 'premium',
      status: 'cancelling',
      currentPeriodEnd: yesterday,
    })
    await upsertSubscription({ userId: current.id, plan: 'premium', status: 'active', currentPeriodEnd: tomorrow })
    await expireSubscriptions()

    expect(await getUserSubscription(active.id)).toMatchObject({ plan: 'free', status: 'expired' })
    expect(await getUserSubscription(cancelling.id)).toMatchObject({ plan: 'free', status: 'expired' })
    expect(await getUserSubscription(current.id)).toMatchObject({ plan: 'premium', status: 'active' })
  })

  it('keeps the plan until the end of the period after a cancellation', async () => {
    const user = await addUser()
    expect(await cancelSubscriptionAtPeriodEnd(user.id)).toBeNull()
    await upsertSubscription({ userId: user.id, plan: 'premium', status: 'active', currentPeriodEnd: tomorrow })
    expect(await cancelSubscriptionAtPeriodEnd(user.id)).toMatchObject({ plan: 'premium', status: 'cancelling' })
    expect(await cancelSubscriptionAtPeriodEnd(user.id)).toBeNull()
  })
})
