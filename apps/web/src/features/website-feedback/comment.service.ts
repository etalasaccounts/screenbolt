import { isWorkspaceMember } from '#/shared/db/active-workspace.queries.server.ts'
import { NotFoundError, ValidationError } from '#/shared/http/errors.ts'
import { deleteObject } from '#/shared/storage/bunny.ts'
import {
  addComment,
  addReply,
  type CommentFilter,
  type CommentStatus,
  countComments,
  deleteComment,
  getComment,
  isVideoInWorkspace,
  listComments,
  listReplies,
  type NewComment,
  type ReplyRow,
  type TeamComment,
  updateComment,
} from './comments.queries.server.ts'
import { checkScreenshot, type Screenshot, saveScreenshot } from './screenshot.server.ts'
import type { FeedbackComment, FeedbackReply } from './types.ts'
import { readPageUrl } from './website-address.ts'
import { getWebsite } from './websites.queries.server.ts'

const PAGE_SIZE = 30

function toComment(row: TeamComment): FeedbackComment {
  const { comment, website, assignee, replyCount } = row
  return {
    id: comment.id,
    website: { id: website.id, name: website.name, isRemoved: website.removedAt !== null },
    author: row.visitorName ?? row.authorName ?? 'Someone',
    isFromVisitor: comment.visitorId !== null,
    body: comment.body,
    pageUrl: comment.pageUrl,
    pageTitle: comment.pageTitle,
    pin: { x: comment.pinX, y: comment.pinY },
    screenshotUrl: comment.screenshotUrl,
    browser: comment.browser,
    screen: { width: comment.screenWidth, height: comment.screenHeight },
    status: comment.status,
    verdict: comment.verdict,
    assignee: assignee
      ? {
          id: assignee.id,
          name: assignee.name ?? assignee.email ?? 'Someone',
          image: assignee.avatarUrl ?? assignee.image,
          hasLeft: row.assigneeMembership === null,
        }
      : null,
    replyCount,
    createdAt: comment.createdAt.toISOString(),
  }
}

function toReply({ reply, authorName, authorImage, authorAvatarUrl, video }: ReplyRow): FeedbackReply {
  return {
    id: reply.id,
    isFromVisitor: reply.isFromVisitor,
    authorId: reply.authorId,
    author: authorName,
    authorImage: authorAvatarUrl ?? authorImage,
    body: reply.body,
    video,
    isSeen: reply.seenAt !== null,
    createdAt: reply.createdAt.toISOString(),
  }
}

/** The cursor is the last comment of the page: "<time>_<id>". */
function readCursor(cursor: string) {
  const [time = '', id = ''] = cursor.split('_')
  const createdAt = new Date(Number(time))
  if (!id || Number.isNaN(createdAt.getTime())) throw new ValidationError('Unknown cursor')
  return { createdAt, id }
}

/** What the team does with comments. The caller has checked that the user is a member of the workspace. */
export class CommentService {
  static async listComments(
    workspaceId: string,
    { cursor, ...filter }: CommentFilter & { cursor?: string | undefined },
  ) {
    const before = cursor ? readCursor(cursor) : undefined
    const [rows, total] = await Promise.all([
      listComments(workspaceId, { ...filter, before, limit: PAGE_SIZE + 1 }),
      countComments(workspaceId, filter),
    ])
    const page = rows.slice(0, PAGE_SIZE)
    const last = page.at(-1)?.comment
    return {
      comments: page.map(toComment),
      /** On every page, not only this one. */
      total,
      nextCursor: rows.length > PAGE_SIZE && last ? `${last.createdAt.getTime()}_${last.id}` : null,
    }
  }

  /** Someone from the team comments, with the Chrome extension. It works without the line of code on the website. */
  static async addComment(
    workspaceId: string,
    authorId: string,
    { websiteId, ...comment }: Omit<NewComment, 'visitorId' | 'authorId' | 'screenshotUrl' | 'status'>,
    screenshot: Screenshot | null,
  ): Promise<{ id: string }> {
    const website = await getWebsite(workspaceId, websiteId)
    if (!website) throw new NotFoundError('Website not found')
    const pageUrl = readPageUrl(website, comment.pageUrl)
    if (!pageUrl) throw new ValidationError('This page is not on the website')
    checkScreenshot(screenshot)

    // The extension sends a comment again when it got no answer.
    if (!(await getComment(workspaceId, comment.id))) {
      const screenshotUrl = await saveScreenshot(website.id, screenshot)
      await addComment({ ...comment, websiteId, pageUrl, authorId, screenshotUrl })
    }
    return { id: comment.id }
  }

  static async getComment(workspaceId: string, id: string) {
    const row = await findComment(workspaceId, id)
    return { comment: toComment(row), replies: (await listReplies([id])).map(toReply) }
  }

  static async updateComment(
    workspaceId: string,
    id: string,
    changes: { status?: CommentStatus | undefined; assigneeId?: string | null | undefined },
  ): Promise<void> {
    await findComment(workspaceId, id)
    const { status, assigneeId } = changes
    if (assigneeId && !(await isWorkspaceMember(workspaceId, assigneeId))) {
      throw new ValidationError('This person is not in the workspace')
    }
    await updateComment(id, {
      // The client's answer was about the previous status.
      ...(status !== undefined && { status, verdict: null }),
      ...(assigneeId !== undefined && { assigneeId }),
    })
  }

  static async reply(
    workspaceId: string,
    id: string,
    reply: { authorId: string; body: string; videoId?: string | undefined },
  ): Promise<{ id: string }> {
    await findComment(workspaceId, id)
    const { authorId, body, videoId } = reply
    if (videoId && !(await isVideoInWorkspace(workspaceId, videoId))) throw new ValidationError('Video not found')
    return {
      id: await addReply({ commentId: id, isFromVisitor: false, authorId, body, videoId: videoId ?? null }),
    }
  }

  static async deleteComment(workspaceId: string, id: string, isVisitorBlocked: boolean): Promise<void> {
    const { comment } = await findComment(workspaceId, id)
    if (comment.screenshotUrl) await deleteObject(comment.screenshotUrl)
    await deleteComment(id, isVisitorBlocked ? comment.visitorId : null)
  }
}

async function findComment(workspaceId: string, id: string): Promise<TeamComment> {
  const row = await getComment(workspaceId, id)
  if (!row) throw new NotFoundError('Comment not found')
  return row
}
