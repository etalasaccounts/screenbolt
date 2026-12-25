import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { useCallback } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'

import { EndingSoon } from '#/features/billing/ending-soon.tsx'
import { useRecording } from '#/features/recording/recording-provider.tsx'
import type { RecordingRequest } from '#/features/recording/recording-request.ts'
import { UnsavedNotice } from '#/features/recording/saving/unsaved-notice.tsx'
import { Library } from '#/features/videos/library/library.tsx'
import { videosQuery } from '#/features/videos/library/use-videos.ts'
import { watchUrl } from '#/features/videos/sharing/share-links.ts'
import { loadRecordingUsage } from '../-components/recording-usage.ts'
import { useShell } from '../-components/shell-query.ts'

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
  const { isOpen, open } = useRecording()
  const queryClient = useQueryClient()
  const router = useRouter()
  const onSearch = useCallback(
    (search: string) => void navigate({ search: search ? { q: search } : {}, replace: true }),
    [navigate],
  )
  if (!shell) return null

  const viewerId = shell.user.id
  const request: RecordingRequest = {
    viewerId,
    loadUsage: () => loadRecordingUsage(queryClient),
    async onSaved(id) {
      const isCopied = await navigator.clipboard.writeText(watchUrl(id)).then(
        () => true,
        () => false,
      )
      void queryClient.invalidateQueries({ queryKey: ['videos'] })
      void queryClient.invalidateQueries({ queryKey: ['shell'] })
      await router.navigate({ to: '/watch/$id', params: { id } })
      toast.success(isCopied ? 'Saved. Your link is copied.' : 'Saved')
    },
  }

  const { plan, endsAt, maxVideos, videoCount } = shell.usage
  return (
    <>
      {plan !== 'free' && endsAt && <EndingSoon plan={plan} endsAt={endsAt} />}
      <UnsavedNotice viewerId={viewerId} isRecording={isOpen} onKeep={(unsaved) => open({ ...request, unsaved })} />
      <Library
        viewerId={viewerId}
        search={q}
        onSearch={onSearch}
        onRecord={() => open(request)}
        full={maxVideos !== null && videoCount >= maxVideos ? { used: videoCount, allowed: maxVideos } : null}
      />
    </>
  )
}
