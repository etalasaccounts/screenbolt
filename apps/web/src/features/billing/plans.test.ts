import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ValidationError } from '#/shared/http/errors.ts'

vi.mock('#/shared/db/subscriptions.queries.server.ts', () => ({
  getUserSubscription: vi.fn(),
}))

vi.mock('#/shared/db/seats.queries.server.ts', () => ({ getBusinessOfTeam: vi.fn(async () => null) }))

vi.mock('#/shared/db/client.ts', () => ({
  db: {
    select: vi.fn(),
  },
}))

import { db } from '#/shared/db/client.ts'
import { getBusinessOfTeam } from '#/shared/db/seats.queries.server.ts'
import { getUserSubscription } from '#/shared/db/subscriptions.queries.server.ts'
import { assertDurationAllowed, assertVideoQuota, getCurrentPlan, getPlanLimits, getUserPlan } from './plans.ts'

const mockGetUserSubscription = vi.mocked(getUserSubscription)
const mockDb = vi.mocked(db)

function mockVideoCount(total: number) {
  ;(mockDb.select as ReturnType<typeof vi.fn>).mockReturnValue({
    from: vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue([{ total }]),
    }),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mockVideoCount(0)
})

describe('getUserPlan', () => {
  it('returns free when no subscription exists', async () => {
    mockGetUserSubscription.mockResolvedValue(null)
    expect(await getUserPlan('user-1')).toBe('free')
  })

  it('returns free when subscription is expired', async () => {
    mockGetUserSubscription.mockResolvedValue({
      id: 'sub-1',
      userId: 'user-1',
      plan: 'pro',
      status: 'expired',
      seats: 1,
      midtransOrderId: null,
      midtransTransactionId: null,
      currentPeriodStart: null,
      currentPeriodEnd: new Date('2020-01-01'),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    expect(await getUserPlan('user-1')).toBe('free')
  })

  it('returns pro when subscription is active and not expired', async () => {
    const future = new Date(Date.now() + 86400_000)
    mockGetUserSubscription.mockResolvedValue({
      id: 'sub-1',
      userId: 'user-1',
      plan: 'pro',
      status: 'active',
      seats: 1,
      midtransOrderId: null,
      midtransTransactionId: null,
      currentPeriodStart: null,
      currentPeriodEnd: future,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    expect(await getUserPlan('user-1')).toBe('pro')
  })
})

describe('getCurrentPlan', () => {
  it('gives Business to someone in the workspace of a Business owner, and says who pays', async () => {
    const paidBy = { ownerName: 'Dana', workspaceName: 'Studio' }
    mockGetUserSubscription.mockResolvedValue(null)
    vi.mocked(getBusinessOfTeam).mockResolvedValueOnce(paidBy)
    expect(await getCurrentPlan('user-1')).toEqual({ plan: 'business', paidBy })
    expect(await getCurrentPlan('user-1')).toEqual({ plan: 'free', paidBy: null })
  })
})

describe('getPlanLimits', () => {
  it('returns correct limits for free', () => {
    const limits = getPlanLimits('free')
    expect(limits.maxVideos).toBe(15)
    expect(limits.maxDurationSeconds).toBe(300)
    expect(limits.fullEditing).toBe(false)
  })

  it('returns correct limits for pro', () => {
    const limits = getPlanLimits('pro')
    expect(limits.maxVideos).toBeNull()
    expect(limits.maxDurationSeconds).toBe(1800)
    expect(limits.fullEditing).toBe(true)
  })

  it('returns correct limits for business', () => {
    const limits = getPlanLimits('business')
    expect(limits.maxVideos).toBeNull()
    expect(limits.maxDurationSeconds).toBeNull()
    expect(limits.fullEditing).toBe(true)
  })
})

describe('assertVideoQuota', () => {
  it('does not throw when free user has fewer than 15 videos', async () => {
    mockGetUserSubscription.mockResolvedValue(null)
    mockVideoCount(14)
    await expect(assertVideoQuota('user-1')).resolves.toBeUndefined()
  })

  it('throws ValidationError when free user has exactly 15 videos', async () => {
    mockGetUserSubscription.mockResolvedValue(null)
    mockVideoCount(15)
    await expect(assertVideoQuota('user-1')).rejects.toThrow(ValidationError)
  })

  it('does not throw when pro user has many videos', async () => {
    const future = new Date(Date.now() + 86400_000)
    mockGetUserSubscription.mockResolvedValue({
      id: 'sub-1',
      userId: 'user-1',
      plan: 'pro',
      status: 'active',
      seats: 1,
      midtransOrderId: null,
      midtransTransactionId: null,
      currentPeriodStart: null,
      currentPeriodEnd: future,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    mockVideoCount(100)
    await expect(assertVideoQuota('user-1')).resolves.toBeUndefined()
  })
})

describe('assertDurationAllowed', () => {
  it('does not throw when free user is within 300s', async () => {
    mockGetUserSubscription.mockResolvedValue(null)
    await expect(assertDurationAllowed('user-1', 300)).resolves.toBeUndefined()
  })

  it('throws ValidationError when free user exceeds 300s', async () => {
    mockGetUserSubscription.mockResolvedValue(null)
    await expect(assertDurationAllowed('user-1', 301)).rejects.toThrow(ValidationError)
  })

  it('allows up to 1800s for pro', async () => {
    const future = new Date(Date.now() + 86400_000)
    mockGetUserSubscription.mockResolvedValue({
      id: 'sub-1',
      userId: 'user-1',
      plan: 'pro',
      status: 'active',
      seats: 1,
      midtransOrderId: null,
      midtransTransactionId: null,
      currentPeriodStart: null,
      currentPeriodEnd: future,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    await expect(assertDurationAllowed('user-1', 1800)).resolves.toBeUndefined()
    await expect(assertDurationAllowed('user-1', 1801)).rejects.toThrow(ValidationError)
  })

  it('allows any duration for business', async () => {
    const future = new Date(Date.now() + 86400_000)
    mockGetUserSubscription.mockResolvedValue({
      id: 'sub-1',
      userId: 'user-1',
      plan: 'business',
      status: 'active',
      seats: 1,
      midtransOrderId: null,
      midtransTransactionId: null,
      currentPeriodStart: null,
      currentPeriodEnd: future,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    await expect(assertDurationAllowed('user-1', 99999)).resolves.toBeUndefined()
  })
})
