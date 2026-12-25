import { getBusinessOfTeam } from '#/shared/db/seats.queries.server.ts'
import { getUserSubscription } from '#/shared/db/subscriptions.queries.server.ts'
import { ValidationError } from '#/shared/http/errors.ts'
import { countUserVideos } from './quota.queries.server.ts'

export type PlanLimits = {
  maxVideos: number | null
  maxDurationSeconds: number | null
  /** Cropping, cutting out a part, and adding audio. Everyone can trim and mute. */
  fullEditing: boolean
}

const PLAN_LIMITS: Record<'free' | 'pro' | 'business', PlanLimits> = {
  free: {
    maxVideos: 15,
    maxDurationSeconds: 300,
    fullEditing: false,
  },
  pro: {
    maxVideos: null,
    maxDurationSeconds: 1800,
    fullEditing: true,
  },
  business: {
    maxVideos: null,
    maxDurationSeconds: null,
    fullEditing: true,
  },
}

export interface CurrentPlan {
  plan: 'free' | 'pro' | 'business'
  /** Who pays, when the plan comes with the workspace of someone else. */
  paidBy: { ownerName: string | null; workspaceName: string } | null
}

/** The best plan that covers someone: their own, or the Business plan of a workspace that they are in. */
export async function getCurrentPlan(userId: string): Promise<CurrentPlan> {
  const own = await getOwnPlan(userId)
  if (own === 'business') return { plan: own, paidBy: null }
  const paidBy = await getBusinessOfTeam(userId)
  return { plan: paidBy ? 'business' : own, paidBy }
}

export async function getUserPlan(userId: string): Promise<CurrentPlan['plan']> {
  return (await getCurrentPlan(userId)).plan
}

/** The plan that someone paid for. */
export async function getOwnPlan(userId: string): Promise<CurrentPlan['plan']> {
  const sub = await getUserSubscription(userId)
  if (!sub) return 'free'
  if (sub.currentPeriodEnd && sub.currentPeriodEnd < new Date()) return 'free'
  if (sub.status === 'active' || sub.status === 'cancelling') return sub.plan
  return 'free'
}

export function getPlanLimits(plan: 'free' | 'pro' | 'business'): PlanLimits {
  return PLAN_LIMITS[plan]
}

export async function assertVideoQuota(userId: string): Promise<void> {
  const plan = await getUserPlan(userId)
  const limits = getPlanLimits(plan)
  if (limits.maxVideos === null) return

  if ((await countUserVideos(userId)) >= limits.maxVideos) {
    throw new ValidationError(
      `Free plan allows a maximum of ${limits.maxVideos} videos. Upgrade to Pro or Business to record more.`,
    )
  }
}

export async function assertDurationAllowed(userId: string, durationSeconds: number): Promise<void> {
  const plan = await getUserPlan(userId)
  const limits = getPlanLimits(plan)
  if (limits.maxDurationSeconds === null) return

  if (durationSeconds > limits.maxDurationSeconds) {
    const minutes = limits.maxDurationSeconds / 60
    throw new ValidationError(`Your plan allows recordings up to ${minutes} minutes. Upgrade to record longer videos.`)
  }
}
