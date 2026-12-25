import type { PaidPlan } from './plan-offers.ts'

/** What someone wants to pay for. */
export interface Purchase {
  plan: PaidPlan
  /** For how many people. Counts only for Business. */
  seats: number
  /** Adds these people to the Business month that runs. */
  isAdding: boolean
}
