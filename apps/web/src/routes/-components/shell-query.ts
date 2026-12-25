import { queryOptions, useQuery } from '@tanstack/react-query'
import { createServerFn } from '@tanstack/react-start'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { BillingService } from '#/features/billing/billing.service.ts'
import { WebsiteService } from '#/features/website-feedback/website.service.ts'
import { WorkspaceService } from '#/features/workspaces/workspace.service.ts'
import { accountQueryConfig } from '#/shared/http/query-config.ts'

// Apart from app-shell.tsx: the loaders need this on every page, and the sidebar only where it shows.

/** The account, the workspaces and the plan, or null for a visitor without a session. */
const getShell = createServerFn().handler(async () => {
  const user = await getCurrentUser()
  if (!user) return null

  const [workspaces, usage, newFeedback] = await Promise.all([
    WorkspaceService.getWorkspacesForUser(user.id),
    BillingService.getUsage(user.id),
    user.activeWorkspaceId ? WebsiteService.countNewComments(user.activeWorkspaceId) : 0,
  ])
  const active = workspaces.find((workspace) => workspace.id === user.activeWorkspaceId) ?? workspaces[0]
  return {
    user: { id: user.id, name: user.name ?? user.email ?? 'You', image: user.avatarUrl ?? user.image },
    workspaces: workspaces.map(({ id, name }) => ({ id, name })),
    activeWorkspace: {
      id: active?.id ?? '',
      name: active?.name ?? 'Workspace',
      memberCount: active?.memberCount ?? 1,
      videoCount: active?.videoCount ?? 0,
    },
    usage,
    newFeedback,
  }
})

/** Every layout with a sidebar shares this query, so moving between them does not load it again. */
export const shellQuery = queryOptions({
  queryKey: ['shell'],
  queryFn: () => getShell(),
  ...accountQueryConfig,
})

export type Shell = NonNullable<Awaited<ReturnType<typeof getShell>>>

/** `loaded` is what the route loader returned. After a change, the query has the newer answer. */
export function useShell(loaded: Shell | null): Shell | null {
  const { data = loaded } = useQuery({ ...shellQuery, initialData: loaded })
  return data
}
