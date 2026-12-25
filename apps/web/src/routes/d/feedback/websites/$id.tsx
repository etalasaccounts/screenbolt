import { createFileRoute } from '@tanstack/react-router'

import { websitesQuery } from '#/features/website-feedback/team/use-websites.ts'
import { WebsiteSetup } from '#/features/website-feedback/team/websites/website-setup.tsx'
import { preloadQueries } from '#/shared/http/query-config.ts'

export const Route = createFileRoute('/d/feedback/websites/$id')({
  loader: ({ context: { queryClient } }) => preloadQueries(queryClient, websitesQuery),
  component: WebsiteRoute,
})

function WebsiteRoute() {
  const { id } = Route.useParams()
  return <WebsiteSetup id={id} />
}
