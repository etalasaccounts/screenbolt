import type { QueryClient } from '@tanstack/react-query'

import type { RecordingUsage } from '#/features/recording/recording-request.ts'
import { shellQuery } from './shell-query.ts'

/** Asks the server again, because the person can change plan or delete a video in another tab. */
export async function loadRecordingUsage(queryClient: QueryClient): Promise<RecordingUsage> {
  const latest = await queryClient.fetchQuery({ ...shellQuery, staleTime: 0 })
  if (!latest) throw new Error('Logged out')
  const { plan, ...usage } = latest.usage
  return { ...usage, planName: `${plan.charAt(0).toUpperCase()}${plan.slice(1)}` }
}
