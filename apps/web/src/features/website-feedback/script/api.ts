import type { Draft } from './store.ts'

export interface SentComment {
  id: string
  body: string
  pageTitle: string
  screenshotUrl: string | null
  status: 'new' | 'doing' | 'done'
  verdict: 'good' | 'not_yet' | null
  createdAt: string
  replies: {
    id: string
    isOwn: boolean
    author: string
    body: string
    video: { id: string; duration: number | null; thumbnailUrl: string | null } | null
    isSeen: boolean
    createdAt: string
  }[]
}

export type Visit =
  | { state: 'on'; name: string; workspaceName: string; audience: 'everyone' | 'link' }
  | { state: 'off'; workspaceName: string }
  | { state: 'unknown' }

/** `isOffline` means that no answer came, so sending again may work. */
export class RequestError extends Error {
  readonly isOffline: boolean
  constructor(message: string, isOffline: boolean) {
    super(message)
    this.isOffline = isOffline
  }
}

const ANSWER_TIMEOUT_MS = 15_000
const UPLOAD_TIMEOUT_MS = 60_000

/** The endpoints under /api/feedback. `origin` is where the script came from. */
export function connect(origin: string, code: string, readToken: () => string) {
  async function ask<Answer>(path: string, init: RequestInit, timeoutMs = ANSWER_TIMEOUT_MS): Promise<Answer> {
    let response: Response
    try {
      response = await fetch(`${origin}/api/feedback/${encodeURIComponent(code)}${path}`, {
        ...init,
        credentials: 'omit',
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch {
      throw new RequestError('No answer', true)
    }
    const answer = await response.json().catch(() => null)
    if (!response.ok || !answer?.success)
      throw new RequestError(answer?.error?.message ?? 'Something went wrong', false)
    return answer.data
  }

  const post = (body?: unknown): RequestInit => ({
    method: 'POST',
    headers: { authorization: `Bearer ${readToken()}`, 'content-type': 'application/json' },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  })

  return {
    visit: () =>
      ask<Visit>('/visit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ host: location.hostname }),
      }),

    listComments: async () => {
      const headers = { authorization: `Bearer ${readToken()}` }
      return (await ask<{ comments: SentComment[] }>('/comments', { headers })).comments
    },

    send(draft: Draft, name: string) {
      const { id, body, pageUrl, pageTitle, selector, pinX, pinY, screenshot } = draft
      const form = new FormData()
      const comment = { id, name, body, pageUrl, pageTitle, selector, pinX, pinY, ...draft.device }
      form.append('comment', JSON.stringify(comment))
      if (screenshot) form.append('screenshot', screenshot, 'screenshot.jpg')
      const headers = { authorization: `Bearer ${readToken()}` }
      return ask<{ id: string }>('/comments', { method: 'POST', headers, body: form }, UPLOAD_TIMEOUT_MS)
    },

    reply: (id: string, body: string) => ask(`/comments/${id}/replies`, post({ body })),
    answer: (id: string, verdict: 'good' | 'not_yet') => ask(`/comments/${id}/answer`, post({ verdict })),
    markSeen: (id: string) => ask(`/comments/${id}/seen`, post()),
  }
}

export type Connection = ReturnType<typeof connect>
