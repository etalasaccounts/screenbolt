import { queryOptions, useQuery } from '@tanstack/react-query'

import { accountQueryConfig } from '#/shared/http/query-config.ts'

interface User {
  id: string
  name: string | null
  email: string | null
  image: string | null
  avatarUrl: string | null
  activeWorkspaceId: string | null
  hasPassword: boolean
}

async function fetchCurrentUser(): Promise<User> {
  const res = await fetch('/api/user')
  if (!res.ok) throw new Error('Failed to load user')
  const body = await res.json()
  return body.data
}

export const currentUserQuery = queryOptions({
  queryKey: ['user'],
  queryFn: fetchCurrentUser,
  ...accountQueryConfig,
})

export function useCurrentUser() {
  return useQuery(currentUserQuery)
}
