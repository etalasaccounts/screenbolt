import { infiniteQueryOptions, queryOptions, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch, apiPatch, apiPost } from '#/shared/http/api-fetch.ts'
import type { FeedbackComment, FeedbackReply } from '../types.ts'

export type CommentStatus = FeedbackComment['status']

export interface BoardFilter {
  websiteId?: string | undefined
  assigneeId?: string | undefined
}

interface CommentsPage {
  comments: FeedbackComment[]
  total: number
  nextCursor: string | null
}

export function commentsQuery(status: CommentStatus, { websiteId, assigneeId }: BoardFilter) {
  return infiniteQueryOptions({
    queryKey: ['feedback', 'comments', status, websiteId, assigneeId],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ status })
      if (websiteId) params.set('websiteId', websiteId)
      if (assigneeId) params.set('assigneeId', assigneeId)
      if (pageParam) params.set('cursor', pageParam)
      return apiFetch<CommentsPage>(`/api/feedback-comments?${params}`)
    },
    initialPageParam: '',
    getNextPageParam: (page) => page.nextCursor,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  })
}

export function useComments(status: CommentStatus, filter: BoardFilter) {
  return useInfiniteQuery(commentsQuery(status, filter))
}

export function commentQuery(id: string) {
  return queryOptions({
    queryKey: ['feedback', 'comment', id],
    queryFn: () =>
      apiFetch<{ comment: FeedbackComment; replies: FeedbackReply[] }>(
        `/api/feedback-comments/${encodeURIComponent(id)}`,
      ),
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  })
}

export function useComment(id: string) {
  return useQuery(commentQuery(id))
}

interface CommentChanges {
  status?: CommentStatus
  assigneeId?: string | null
}

/** What the team can do with a comment. An action rejects when it fails. */
export function useCommentActions(id: string) {
  const queryClient = useQueryClient()

  /** The sidebar counts the new comments. */
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['feedback'] }),
      queryClient.invalidateQueries({ queryKey: ['shell'] }),
    ])

  return {
    async update(changes: CommentChanges) {
      await apiPatch(`/api/feedback-comments/${id}`, changes)
      // The columns of the board load on their own, so an old copy could show the comment in two of them.
      if (changes.status) queryClient.removeQueries({ queryKey: ['feedback', 'comments'], type: 'inactive' })
      await refresh()
    },
    async reply(reply: { body: string; videoId?: string | undefined }) {
      await apiPost(`/api/feedback-comments/${id}/replies`, reply)
      await refresh()
    },
    async remove({ isVisitorBlocked }: { isVisitorBlocked: boolean }) {
      await apiFetch(`/api/feedback-comments/${id}${isVisitorBlocked ? '?block=true' : ''}`, { method: 'DELETE' })
      // Not the comment itself, because its page is still open.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['feedback', 'comments'] }),
        queryClient.invalidateQueries({ queryKey: ['feedback', 'websites'] }),
        queryClient.invalidateQueries({ queryKey: ['shell'] }),
      ])
    },
  }
}
