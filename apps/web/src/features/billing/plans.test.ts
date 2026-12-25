import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ValidationError } from '#/shared/http/errors.ts'

vi.mock('#/shared/db/subscriptions.queries.server.ts', () => ({
  getUserSubscription: vi.fn(),
}))

vi.mock('#/shared/db/seats.queries.server.ts', () => ({ getPremiumOfTeam: vi.fn(async () => null) }))

vi.mock('#/shared/db/client.ts', () => ({
  db: {
    select: vi.fn(),
  },
}))

import { db } from '#/shared/db/client.ts'
import { getPremiumOfTeam } from '#/shared/db/seats.queries.server.ts'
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
      plan: 'premium',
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

  it('returns premium when subscription is active and not expired', async () => {
    const future = new Date(Date.now() + 86400_000)
    mockGetUserSubscription.mockResolvedValue({
      id: 'sub-1',
      userId: 'user-1',
      plan: 'premium',
      status: 'active',
      seats: 1,
      midtransOrderId: null,
      midtransTransactionId: null,
      currentPeriodStart: null,
      currentPeriodEnd: future,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    expect(await getUserPlan('user-1')).toBe('premium')
  })
})

describe('getCurrentPlan', () => {
  it('gives Premium to someone in the workspace of a Premium owner, and says who pays', async () => {
    const paidBy = { ownerName: 'Dana', workspaceName: 'Studio' }
    mockGetUserSubscription.mockResolvedValue(null)
    vi.mocked(getPremiumOfTeam).mockResolvedValueOnce(paidBy)
    expect(await getCurrentPlan('user-1')).toEqual({ plan: 'premium', paidBy })
    expect(await getCurrentPlan('user-1')).toEqual({ plan: 'free', paidBy: null })
  })
})

describe('getPlanLimits', () => {
  it('returns correct limits for free', () => {
    const limits = getPlanLimits('free')
    expect(limits.maxVideos).toBe(25)
    expect(limits.maxDurationSeconds).toBe(300)
    expect(limits.fullEditing).toBe(false)
  })

  it('returns correct limits for premium', () => {
    expect(getPlanLimits('premium')).toEqual({ maxVideos: null, maxDurationSeconds: 7200, fullEditing: true })
  })
})

describe('assertVideoQuota', () => {
  it('does not throw when free user has fewer than 25 videos', async () => {
    mockGetUserSubscription.mockResolvedValue(null)
    mockVideoCount(24)
    await expect(assertVideoQuota('user-1')).resolves.toBeUndefined()
  })

  it('throws ValidationError when free user has exactly 25 videos', async () => {
    mockGetUserSubscription.mockResolvedValue(null)
    mockVideoCount(25)
    await expect(assertVideoQuota('user-1')).rejects.toThrow(ValidationError)
  })

  it('does not throw when premium user has many videos', async () => {
    const future = new Date(Date.now() + 86400_000)
    mockGetUserSubscription.mockResolvedValue({
      id: 'sub-1',
      userId: 'user-1',
      plan: 'premium',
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

  it('allows up to two hours for premium', async () => {
    mockGetUserSubscription.mockResolvedValue({ plan: 'premium', status: 'active', currentPeriodEnd: null } as any)
    await expect(assertDurationAllowed('user-1', 7200)).resolves.toBeUndefined()
    await expect(assertDurationAllowed('user-1', 7201)).rejects.toThrow('up to 2 hours')
  })
})
