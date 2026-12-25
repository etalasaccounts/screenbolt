import { createHash, createHmac, randomUUID } from 'node:crypto'

import { addAttempt, removeAttempt } from '#/shared/db/attempts.queries.server.ts'
import { ForbiddenError, NotFoundError, TooManyRequestsError, ValidationError } from '#/shared/http/errors.ts'
import { addComment, addReply, listReplies, markRepliesSeen, updateComment } from './comments.queries.server.ts'
import { checkScreenshot, type Screenshot, saveScreenshot } from './screenshot.server.ts'
import { findVisitor, getOwnComment, listOwnComments, saveVisitor } from './visitors.queries.server.ts'
import { isHostOf, readPageUrl } from './website-address.ts'
import { getWebsiteByCode, markUnknownHost, markWebsiteSeen } from './websites.queries.server.ts'

const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_ADDRESS = 60
/** Stops someone who writes from many addresses. High enough for a whole team of clients. */
const MAX_PER_WEBSITE = 600

export interface VisitorComment {
  id: string
  name: string
  body: string
  pageUrl: string
  pageTitle: string
  selector: string | null
  pinX: number
  pinY: number
  browser: string
  screenWidth: number
  screenHeight: number
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/** The address of a visitor is personal data, so only a keyed hash of it is saved, for ten minutes. */
function hashAddress(address: string): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET
  if (!secret) throw new Error('AUTH_SECRET is not set')
  return createHmac('sha256', secret).update(`feedback:${address}`).digest('hex')
}

async function limitAttempts(websiteId: string, address: string): Promise<void> {
  const subject = `feedback:${websiteId}`
  const visitor = hashAddress(address)
  const attemptId = randomUUID()
  const attempts = await addAttempt(subject, visitor, attemptId, new Date(Date.now() + WINDOW_MS))
  const own = attempts.filter((attempt) => attempt === visitor).length
  if (own > MAX_PER_ADDRESS || attempts.length > MAX_PER_WEBSITE) {
    await removeAttempt(subject, visitor, attemptId)
    throw new TooManyRequestsError('That’s a lot at once. Try again in a few minutes.')
  }
}

async function findOpenWebsite(code: string) {
  const website = await getWebsiteByCode(code)
  if (!website || website.removedAt || website.isHidden) throw new NotFoundError('This link is switched off')
  return website
}

/** Someone who wrote before. A website that takes a break still shows its old comments. */
async function findKnownVisitor(code: string, token: string) {
  const website = await getWebsiteByCode(code)
  if (!website || website.removedAt) throw new NotFoundError('This link is switched off')
  const visitor = await findVisitor(website.id, hashToken(token))
  return visitor && !visitor.blockedAt ? { website, visitor } : null
}

async function findOwn(code: string, token: string, commentId: string) {
  const known = await findKnownVisitor(code, token)
  const comment = known && (await getOwnComment(known.visitor.id, commentId))
  if (!known || !comment) throw new NotFoundError('Comment not found')
  return { ...known, comment }
}

/** What a client does on their own website. They have no account: a secret token in their browser stands for them. */
export class VisitorService {
  /** Answers the script when a page of the website opens, and notes that the button works. */
  static async visit(code: string, host: string) {
    const website = await getWebsiteByCode(code)
    if (!website) return { state: 'unknown' as const }
    const { name, workspaceName, audience } = website
    if (website.removedAt || website.isHidden) return { state: 'off' as const, workspaceName }
    if (!isHostOf(website, host)) {
      if (host.includes('.') && host.length <= 253) await markUnknownHost(website.id, host)
      return { state: 'unknown' as const }
    }
    await markWebsiteSeen(website.id)
    return { state: 'on' as const, name, workspaceName, audience }
  }

  static async sendComment(
    code: string,
    token: string,
    address: string,
    { name, ...comment }: VisitorComment,
    screenshot: Screenshot | null,
  ): Promise<{ id: string }> {
    const website = await findOpenWebsite(code)
    const pageUrl = readPageUrl(website, comment.pageUrl)
    if (!pageUrl) throw new ValidationError('This page is not on the website')
    checkScreenshot(screenshot)
    await limitAttempts(website.id, address)

    const visitor = await saveVisitor(website.id, hashToken(token), name)
    if (visitor.blockedAt) throw new ForbiddenError('You can’t comment on this website')

    // The browser sends a comment again when it got no answer.
    if (await getOwnComment(visitor.id, comment.id)) return { id: comment.id }

    await addComment({
      ...comment,
      pageUrl,
      websiteId: website.id,
      visitorId: visitor.id,
      screenshotUrl: await saveScreenshot(website.id, screenshot),
    })
    return { id: comment.id }
  }

  static async listComments(code: string, token: string) {
    const known = await findKnownVisitor(code, token)
    if (!known) return { comments: [] }

    const comments = await listOwnComments(known.visitor.id)
    const replies = await listReplies(comments.map(({ id }) => id))
    return {
      comments: comments.map((comment) => ({
        id: comment.id,
        body: comment.body,
        pageTitle: comment.pageTitle,
        screenshotUrl: comment.screenshotUrl,
        status: comment.status,
        verdict: comment.verdict,
        createdAt: comment.createdAt.toISOString(),
        replies: replies
          .filter(({ reply }) => reply.commentId === comment.id)
          .map(({ reply, authorName, video }) => ({
            id: reply.id,
            isOwn: reply.isFromVisitor,
            author: authorName ?? known.website.workspaceName,
            body: reply.body,
            video,
            isSeen: reply.seenAt !== null,
            createdAt: reply.createdAt.toISOString(),
          })),
      })),
    }
  }

  static async markSeen(code: string, token: string, commentId: string): Promise<void> {
    const { comment } = await findOwn(code, token, commentId)
    await markRepliesSeen(comment.id)
  }

  static async reply(
    code: string,
    token: string,
    address: string,
    commentId: string,
    body: string,
  ): Promise<{ id: string }> {
    const { website, comment } = await findOwn(code, token, commentId)
    await limitAttempts(website.id, address)
    return { id: await addReply({ commentId: comment.id, isFromVisitor: true, body }) }
  }

  /** "Looks good" closes the comment. "Not yet" gives it back to the team. */
  static async answer(code: string, token: string, commentId: string, verdict: 'good' | 'not_yet'): Promise<void> {
    const { comment } = await findOwn(code, token, commentId)
    await updateComment(comment.id, { verdict, status: verdict === 'good' ? 'done' : 'doing' })
  }
}
