import { queryOptions, useQuery } from '@tanstack/react-query'

import { accountQueryConfig } from '#/shared/http/query-config.ts'

export interface WorkspaceMember {
  userId: string
  name: string | null
  email: string | null
  image: string | null
  role: 'owner' | 'member'
  joinedAt: string
}

/** Whether someone new can join, or what stands in the way. */
export type Room = 'open' | 'full' | 'needs-premium'

interface WorkspaceMembersResponse {
  members: WorkspaceMember[]
  viewerRole: 'owner' | 'member'
  room: Room
}

async function fetchWorkspaceMembers(): Promise<WorkspaceMembersResponse> {
  const res = await fetch('/api/workspace/members')
  if (!res.ok) throw new Error('Failed to load workspace members')
  const body = await res.json()
  return body.data
}

export const workspaceMembersQuery = queryOptions({
  queryKey: ['workspace-members'],
  queryFn: fetchWorkspaceMembers,
  ...accountQueryConfig,
})

export function useWorkspaceMembers() {
  return useQuery(workspaceMembersQuery)
}
