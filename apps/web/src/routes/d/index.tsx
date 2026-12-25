import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { useCallback } from 'react'
import { z } from 'zod'

import { EndingSoon } from '#/features/billing/ending-soon'
import { useRecording } from '#/features/recording/recording-provider'
import { Library } from '#/features/videos/library/library'
import { videosQuery } from '#/features/videos/library/use-videos'
import { useShell } from '../-components/shell-query'

const parent = getRouteApi('/d')

export const Route = createFileRoute('/d/')({
  validateSearch: z.object({ q: z.string().optional() }),
  loaderDeps: ({ search }) => ({ q: search.q ?? '' }),
  loader: ({ context: { queryClient }, deps }) => {
    // The query calls our API from the browser. Not awaited, so the page can show its skeleton.
    if (typeof window !== 'undefined') void queryClient.prefetchInfiniteQuery(videosQuery(deps.q))
  },
  component: LibraryPage,
})

function LibraryPage() {
  const shell = useShell(parent.useLoaderData())
  const { q = '' } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { openPanel } = useRecording()
  const onSearch = useCallback(
    (search: string) => void navigate({ search: search ? { q: search } : {}, replace: true }),
    [navigate],
  )
  if (!shell) return null

  const { plan, endsAt, maxVideos, videoCount } = shell.usage
  return (
    <>
      {plan !== 'free' && endsAt && <EndingSoon plan={plan} endsAt={endsAt} />}
      <Library
        viewerId={shell.user.id}
        search={q}
        onSearch={onSearch}
        onRecord={openPanel}
        full={maxVideos !== null && videoCount >= maxVideos ? { used: videoCount, allowed: maxVideos } : null}
      />
    </>
  )
}
