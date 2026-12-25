import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { FeedbackBoard } from '#/features/website-feedback/team/board/feedback-board'
import { commentsQuery } from '#/features/website-feedback/team/use-comments'
import { websitesQuery } from '#/features/website-feedback/team/use-websites'
import { preloadQueries } from '#/shared/http/query-config'

export const Route = createFileRoute('/d/feedback/')({
  validateSearch: z.object({ website: z.string().optional(), person: z.string().optional() }),
  loaderDeps: ({ search }) => ({ websiteId: search.website, assigneeId: search.person }),
  loader: ({ context: { queryClient }, deps }) => {
    preloadQueries(queryClient, websitesQuery)
    if (typeof window === 'undefined') return
    for (const status of ['new', 'doing', 'done'] as const) {
      void queryClient.prefetchInfiniteQuery(commentsQuery(status, deps))
    }
  },
  component: FeedbackRoute,
})

function FeedbackRoute() {
  const { website, person } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <FeedbackBoard
      filter={{ websiteId: website, assigneeId: person }}
      onFilter={({ websiteId, assigneeId }) =>
        void navigate({
          search: { ...(websiteId && { website: websiteId }), ...(assigneeId && { person: assigneeId }) },
          replace: true,
        })
      }
    />
  )
}
