import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { workspaceMembersQuery } from '#/features/workspaces/use-workspace-members'
import { WorkspacePage } from '#/features/workspaces/workspace-page'
import { preloadQueries } from '#/shared/http/query-config'
import { useShell } from '../-components/shell-query'

const parent = getRouteApi('/d')

export const Route = createFileRoute('/d/workspace')({
  loader: ({ context: { queryClient } }) => preloadQueries(queryClient, workspaceMembersQuery),
  component: WorkspaceRoute,
})

function WorkspaceRoute() {
  const shell = useShell(parent.useLoaderData())
  if (!shell) return null
  return <WorkspacePage workspace={shell.activeWorkspace} viewerId={shell.user.id} />
}
