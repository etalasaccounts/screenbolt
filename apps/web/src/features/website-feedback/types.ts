/** What the endpoints for the team send. The services return these, and the screens read them. */

export interface Website {
  id: string
  /** Stands in the line of code on the website. */
  code: string
  name: string
  host: string
  extraHosts: string[]
  audience: 'everyone' | 'link'
  isHidden: boolean
  /** "owner/name" of the repository that gets the issues. */
  githubRepository: string | null
  /** Another website that has our code. The team decides if it belongs here. */
  unknownHost: string | null
  /** When a page of the website last loaded the button. */
  lastSeenAt: string | null
  newCount: number
  doingCount: number
  totalCount: number
}

export interface WebsiteChanges {
  name?: string | undefined
  audience?: Website['audience'] | undefined
  isHidden?: boolean | undefined
  githubRepository?: string | null | undefined
  /** What to do with the unknown address that has our code. */
  unknownHost?: 'add' | 'ignore' | undefined
}

export interface FeedbackComment {
  id: string
  website: { id: string; name: string; isRemoved: boolean }
  author: string
  isFromVisitor: boolean
  body: string
  pageUrl: string
  pageTitle: string
  /** Where the client clicked in the screenshot, from 0 to 1. */
  pin: { x: number; y: number }
  screenshotUrl: string | null
  browser: string
  screen: { width: number; height: number }
  status: 'new' | 'doing' | 'done'
  /** What the client said about the result. */
  verdict: 'good' | 'not_yet' | null
  assignee: { id: string; name: string; image: string | null; hasLeft: boolean } | null
  replyCount: number
  createdAt: string
}

export interface FeedbackReply {
  id: string
  isFromVisitor: boolean
  authorId: string | null
  author: string | null
  authorImage: string | null
  body: string
  video: { id: string; duration: number | null; thumbnailUrl: string | null } | null
  isSeen: boolean
  createdAt: string
}
