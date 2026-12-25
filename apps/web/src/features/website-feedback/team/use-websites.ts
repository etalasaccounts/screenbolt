import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiFetch, apiPatch } from '#/shared/http/api-fetch.ts'
import type { Website, WebsiteChanges } from '../types.ts'

export interface TeamMember {
  id: string
  name: string
  image: string | null
}

/** The websites of the workspace, and the people who can take a comment. */
export const websitesQuery = queryOptions({
  queryKey: ['feedback', 'websites'],
  queryFn: () => apiFetch<{ websites: Website[]; members: TeamMember[] }>('/api/websites'),
  staleTime: 1000 * 30,
  refetchOnWindowFocus: true,
})

const LOOK_AGAIN_MS = 4000

/** `isWaiting` asks again every few seconds, to notice the button as soon as it is on the website. */
export function useWebsites({ isWaiting = false } = {}) {
  return useQuery({ ...websitesQuery, refetchInterval: isWaiting && LOOK_AGAIN_MS })
}

/** What the team can change on a website. Every action reports a failure, and says if it worked. */
export function useWebsiteActions(id: string) {
  const queryClient = useQueryClient()

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    try {
      await action()
      await queryClient.invalidateQueries({ queryKey: ['feedback'] })
      return true
    } catch {
      toast.error('That didn’t save. Try once more.')
      return false
    }
  }

  return {
    update: (changes: WebsiteChanges) => run(() => apiPatch(`/api/websites/${id}`, changes)),
    remove: () => run(() => apiFetch(`/api/websites/${id}`, { method: 'DELETE' })),
  }
}
