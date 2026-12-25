import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { websitesQuery } from '#/features/website-feedback/team/use-websites'
import { WebsiteList } from '#/features/website-feedback/team/websites/website-list'
import { preloadQueries } from '#/shared/http/query-config'
import { useShell } from '../../../-components/shell-query'

const parent = getRouteApi('/d')

export const Route = createFileRoute('/d/feedback/websites/')({
  loader: ({ context: { queryClient } }) => preloadQueries(queryClient, websitesQuery),
  component: WebsitesRoute,
})

function WebsitesRoute() {
  const shell = useShell(parent.useLoaderData())
  if (!shell) return null
  return <WebsiteList workspaceName={shell.activeWorkspace.name} />
}
