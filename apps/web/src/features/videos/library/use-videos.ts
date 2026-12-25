import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query'

import { apiFetch } from '#/shared/http/api-fetch.ts'

export interface LibraryVideo {
  id: string
  title: string
  thumbnailUrl: string | null
  duration: number | null
  createdAt: string
  views: number
  user: { id: string; name: string | null }
}

export interface TimeSaved {
  seconds: number
  videoCount: number
  windowDays: number
}

interface VideosPage {
  videos: LibraryVideo[]
  nextCursor: string | null
  /** The number of videos in the workspace, whatever the search is. */
  total: number
  timeSaved: TimeSaved
}

/** The key starts with 'videos', so that invalidating ['videos'] refreshes every search. */
export function videosQuery(search: string) {
  return infiniteQueryOptions({
    queryKey: ['videos', search],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams()
      if (search) params.set('q', search)
      if (pageParam) params.set('cursor', pageParam)
      return apiFetch<VideosPage>(`/api/videos?${params}`)
    },
    initialPageParam: '',
    getNextPageParam: (page) => page.nextCursor,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
  })
}

export function useVideos(search: string) {
  return useInfiniteQuery(videosQuery(search))
}
