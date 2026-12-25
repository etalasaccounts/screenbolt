import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { z } from 'zod'

import { useRecording } from '#/features/recording/recording-provider'
import { CommentPage } from '#/features/website-feedback/team/comment/comment-page'
import { commentQuery } from '#/features/website-feedback/team/use-comments'
import { websitesQuery } from '#/features/website-feedback/team/use-websites'
import { preloadQueries } from '#/shared/http/query-config'
import { loadRecordingUsage } from '../../-components/recording-usage'
import { useShell } from '../../-components/shell-query'

const parent = getRouteApi('/d')

export const Route = createFileRoute('/d/feedback/$id')({
  // The recording that waits to be sent. In the address, so that a reload does not lose it.
  validateSearch: z.object({ video: z.string().optional() }),
  loader: ({ context: { queryClient }, params }) => {
    preloadQueries(queryClient, commentQuery(params.id))
    preloadQueries(queryClient, websitesQuery)
  },
  component: CommentRoute,
})

function CommentRoute() {
  const shell = useShell(parent.useLoaderData())
  const { id } = Route.useParams()
  const { video } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { open } = useRecording()
  const queryClient = useQueryClient()
  if (!shell) return null

  return (
    <CommentPage
      key={id}
      id={id}
      viewerId={shell.user.id}
      video={{
        videoId: video,
        onRecord: () =>
          open({
            viewerId: shell.user.id,
            loadUsage: () => loadRecordingUsage(queryClient),
            async onSaved(videoId) {
              void queryClient.invalidateQueries({ queryKey: ['videos'] })
              void queryClient.invalidateQueries({ queryKey: ['shell'] })
              await navigate({ to: '/d/feedback/$id', params: { id }, search: { video: videoId } })
            },
          }),
        onRemove: () => void navigate({ search: {}, replace: true }),
      }}
      onDeleted={() => void navigate({ to: '/d/feedback' })}
    />
  )
}
