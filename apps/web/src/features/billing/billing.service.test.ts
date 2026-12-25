import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('#/shared/db/subscriptions.queries.server', () => ({
  activatePaidOrder: vi.fn(),
  getUserSubscription: vi.fn(),
  upsertSubscription: vi.fn(),
}))
vi.mock('./quota.queries.server', () => ({ countUserVideos: vi.fn() }))

import { activatePaidOrder, getUserSubscription, upsertSubscription } from '#/shared/db/subscriptions.queries.server'
import { BillingService } from './billing.service'
import { verifyWebhookSignature } from './midtrans'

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

describe('handleWebhookNotification', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubEnv('MIDTRANS_SERVER_KEY', 'server-key')
  })

  it('turns the plan on when an order is paid', async () => {
    expect(await BillingService.handleWebhookNotification(notification('settlement'))).toEqual({ valid: true })
    expect(activatePaidOrder).toHaveBeenCalledWith({ plan: 'pro', userId, orderId, transactionId: 't-1' })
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
