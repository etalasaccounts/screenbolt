import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('#/shared/db/subscriptions.queries.server.ts', () => ({
  activatePaidOrder: vi.fn(),
  addOrder: vi.fn(),
  getOrder: vi.fn(),
  getUserSubscription: vi.fn(),
  upsertSubscription: vi.fn(),
}))
vi.mock('#/shared/db/seats.queries.server.ts', () => ({
  getSeats: vi.fn(),
  getPremiumOfTeam: vi.fn(async () => null),
}))
vi.mock('./quota.queries.server.ts', () => ({ countUserVideos: vi.fn() }))

import { getSeats } from '#/shared/db/seats.queries.server.ts'
import {
  activatePaidOrder,
  addOrder,
  getOrder,
  getUserSubscription,
  upsertSubscription,
} from '#/shared/db/subscriptions.queries.server.ts'
import { ValidationError } from '#/shared/http/errors.ts'
import { BillingService } from './billing.service.ts'
import { verifyWebhookSignature } from './midtrans.ts'
import type { Purchase } from './purchase.ts'

const userId = '11111111-2222-3333-4444-555555555555'
const orderId = `sb-pro-${userId.replaceAll('-', '')}-ab12`

function notification(status: string) {
  return {
    order_id: orderId,
    transaction_status: status,
    status_code: '200',
    gross_amount: '50000.00',
    transaction_id: 't-1',
    signature_key: verifyWebhookSignature(orderId, '200', '50000.00', 'server-key'),
  }
}

describe('createCheckoutToken', () => {
  const day = 24 * 60 * 60 * 1000
  const charge = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubEnv('MIDTRANS_SERVER_KEY', 'server-key')
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      charge(JSON.parse(String(init.body)).transaction_details.gross_amount)
      return Response.json({ token: 't', redirect_url: 'https://pay.example.test' })
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  function onPremium(seats: number, people: number) {
    vi.mocked(getSeats).mockResolvedValue({ hasPremium: true, seats, people })
    vi.mocked(getUserSubscription).mockResolvedValue({
      plan: 'premium',
      status: 'active',
      currentPeriodEnd: new Date(Date.now() + 15 * day - 1000),
    } as any)
  }
  const buy = (purchase: Purchase) => BillingService.createCheckoutToken(userId, 'dana@example.test', 'Dana', purchase)

  it('charges for each person, for a month or a year', async () => {
    vi.mocked(getSeats).mockResolvedValue({ hasPremium: false, seats: 1, people: 2 })
    const { orderId } = await buy({ seats: 3, months: 1, isAdding: false })
    expect(charge).toHaveBeenLastCalledWith(297_000)
    expect(orderId.length).toBeLessThanOrEqual(50)
    expect(addOrder).toHaveBeenLastCalledWith({ id: orderId, userId, seats: 3, months: 1, isAdding: false })
    await buy({ seats: 2, months: 12, isAdding: false })
    expect(charge).toHaveBeenLastCalledWith(1_980_000)
  })

  it('does not sell Premium for fewer people than there are', async () => {
    vi.mocked(getSeats).mockResolvedValue({ hasPremium: false, seats: 1, people: 3 })
    await expect(buy({ seats: 2, months: 1, isAdding: false })).rejects.toThrow(ValidationError)
    expect(charge).not.toHaveBeenCalled()
  })

  it('charges more time for the same people, whatever the browser asks', async () => {
    onPremium(4, 2)
    await buy({ seats: 1, months: 1, isAdding: false })
    expect(charge).toHaveBeenLastCalledWith(396_000)
  })

  it('charges added people for the days that are left', async () => {
    onPremium(2, 2)
    await buy({ seats: 2, months: 1, isAdding: true })
    expect(charge).toHaveBeenLastCalledWith(99_000)
  })

  it('adds people only to a plan that runs', async () => {
    vi.mocked(getSeats).mockResolvedValue({ hasPremium: false, seats: 1, people: 1 })
    await expect(buy({ seats: 1, months: 1, isAdding: true })).rejects.toThrow(ValidationError)
  })
})

describe('handleWebhookNotification', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubEnv('MIDTRANS_SERVER_KEY', 'server-key')
  })

  it('turns the plan on when an order is paid', async () => {
    expect(await BillingService.handleWebhookNotification(notification('settlement'))).toEqual({ valid: true })
    expect(activatePaidOrder).toHaveBeenCalledWith({
      userId,
      seats: 1,
      months: 1,
      isAdding: false,
      orderId,
      transactionId: 't-1',
    })
  })

  it('gives what the order says', async () => {
    vi.mocked(getOrder).mockResolvedValueOnce({
      id: orderId,
      userId,
      seats: 3,
      months: 12,
      isAdding: true,
    } as any)
    await BillingService.handleWebhookNotification(notification('settlement'))
    expect(activatePaidOrder).toHaveBeenCalledWith(expect.objectContaining({ seats: 3, months: 12, isAdding: true }))
  })

  it('refuses a notification with a wrong signature', async () => {
    const forged = { ...notification('settlement'), signature_key: 'forged' }
    expect(await BillingService.handleWebhookNotification(forged)).toEqual({ valid: false })
    expect(activatePaidOrder).not.toHaveBeenCalled()
  })

  it('keeps a paid plan when another order expires', async () => {
    vi.mocked(getUserSubscription).mockResolvedValueOnce({ midtransOrderId: 'sb-pro-another' } as any)
    await BillingService.handleWebhookNotification(notification('expire'))
    expect(upsertSubscription).not.toHaveBeenCalled()
  })

  it('ends the plan when its own order is cancelled', async () => {
    vi.mocked(getUserSubscription).mockResolvedValueOnce({ midtransOrderId: orderId } as any)
    await BillingService.handleWebhookNotification(notification('cancel'))
    expect(upsertSubscription).toHaveBeenCalledWith(expect.objectContaining({ userId, plan: 'free' }))
  })
})
