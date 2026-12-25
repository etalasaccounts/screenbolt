import { queryOptions, useQuery } from '@tanstack/react-query'

interface VideoListItem {
  id: string
  title: string
  videoUrl: string
  thumbnailUrl: string | null
  duration: number | null
  createdAt: string
  views: number
  user: { name: string | null; email: string | null } | null
}

interface TimeSaved {
  seconds: number
  videoCount: number
  windowDays: number
}

interface VideoLibrary {
  videos: VideoListItem[]
  timeSaved: TimeSaved
}

async function fetchPage(cursor: string | null): Promise<VideoLibrary & { nextCursor: string | null }> {
  const res = await fetch(cursor ? `/api/videos?cursor=${encodeURIComponent(cursor)}` : '/api/videos')
  if (res.status === 400) {
    throw new Error('NO_ACTIVE_WORKSPACE')
  }
  if (!res.ok) throw new Error('Failed to load videos')
  const body = await res.json()
  return body.data
}

/** Reads every page, because the library has no button for more yet. */
async function fetchVideos(): Promise<VideoLibrary> {
  const { videos, timeSaved, nextCursor } = await fetchPage(null)
  let cursor = nextCursor
  while (cursor) {
    const page = await fetchPage(cursor)
    videos.push(...page.videos)
    cursor = page.nextCursor
  }
  return { videos, timeSaved }
}

export const videosQuery = queryOptions({
  queryKey: ['videos'],
  queryFn: fetchVideos,
  staleTime: 1000 * 60 * 5, // 5 minutes
  gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
  refetchOnWindowFocus: true,
})

export function useVideos() {
  return useQuery(videosQuery)
}
