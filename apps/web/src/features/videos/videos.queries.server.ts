import { and, countDistinct, desc, eq, gt, gte, ilike, or, sql } from 'drizzle-orm'
import { db } from '#/shared/db/client.ts'
import { firstRow } from '#/shared/db/first-row.ts'
import { comments, users, videos, videoViews, workspaces } from '#/shared/db/schema.ts'

const MAX_COMMENTS = 500

/** A sitemap may hold 50,000 addresses, and the other pages need some. */
const MAX_SITEMAP_VIDEOS = 45_000

export type VideoSource = 'local' | 'bunny' | 'drive' | 'dropbox'

/** Where a page of videos ended: when the last one was made, to the microsecond, and its id. */
export type VideoCursor = { createdAtMicros: string; id: string }

/** Someone who is not the owner. Visitors without an account have no user id. */
const viewByOther = sql`${videoViews.userId} is distinct from ${videos.userId}`

/** One page of the videos in a workspace, newest first. Asks for one extra row to see if there is more. */
export async function getVideos(
  workspaceId: string,
  { limit, after, search }: { limit: number; after?: VideoCursor | undefined; search?: string | undefined },
) {
  // The visitor's own % and _ are letters, not wildcards.
  const pattern = search && `%${search.replace(/[\\%_]/g, '\\$&')}%`
  const rows = await db
    .select({
      id: videos.id,
      title: videos.title,
      videoUrl: videos.videoUrl,
      thumbnailUrl: videos.thumbnailUrl,
      duration: videos.duration,
      source: videos.source,
      createdAt: videos.createdAt,
      updatedAt: videos.updatedAt,
      // A Date drops the microseconds, and then two videos could look equally old.
      createdAtMicros: sql<string>`(extract(epoch from ${videos.createdAt}) * 1000000)::bigint::text`,
      views: db.$count(videoViews, and(eq(videoViews.videoId, videos.id), viewByOther)),
      user: { id: users.id, name: users.name, email: users.email, avatarUrl: users.avatarUrl },
      workspace: { id: workspaces.id, name: workspaces.name },
    })
    .from(videos)
    .innerJoin(users, eq(users.id, videos.userId))
    .innerJoin(workspaces, eq(workspaces.id, videos.workspaceId))
    .where(
      and(
        eq(videos.workspaceId, workspaceId),
        pattern ? or(ilike(videos.title, pattern), ilike(users.name, pattern)) : undefined,
        after &&
          sql`(${videos.createdAt}, ${videos.id}) < ('epoch'::timestamptz + ${after.createdAtMicros}::bigint * interval '1 microsecond', ${after.id})`,
      ),
    )
    .orderBy(desc(videos.createdAt), desc(videos.id))
    .limit(limit + 1)
  return { videos: rows.slice(0, limit), hasMore: rows.length > limit }
}

export async function countVideos(workspaceId: string): Promise<number> {
  return db.$count(videos, eq(videos.workspaceId, workspaceId))
}

/** Length times viewers, for the videos in a workspace that someone else watched since a date. */
export async function getTimeSaved(workspaceId: string, since: Date) {
  const [row] = await db
    .select({
      seconds: sql<number>`coalesce(sum(${videos.duration}), 0)`.mapWith(Number),
      videoCount: countDistinct(videos.id),
    })
    .from(videos)
    .innerJoin(videoViews, eq(videoViews.videoId, videos.id))
    .where(
      and(eq(videos.workspaceId, workspaceId), gt(videos.duration, 0), viewByOther, gte(videoViews.viewedAt, since)),
    )
  return row ?? { seconds: 0, videoCount: 0 }
}

export async function getVideo(id: string) {
  return (
    (await db.query.videos.findFirst({
      where: eq(videos.id, id),
      with: {
        user: {
          columns: { id: true, name: true, email: true, avatarUrl: true },
        },
        workspace: {
          columns: { id: true, name: true },
        },
        // userId and viewedAt are needed to attribute views: the owner's own views
        // are excluded from counts, and time-saved is windowed by date.
        videoViews: {
          columns: { id: true, userId: true, viewedAt: true },
        },
      },
    })) ?? null
  )
}

export async function getVideoWithComments(id: string) {
  const video = await getVideo(id)
  if (!video) return null
  const videoComments = await getCommentsForVideo(id)
  return { ...video, comments: videoComments }
}

/** The newest comments, oldest first. */
export async function getCommentsForVideo(videoId: string) {
  const newest = await db.query.comments.findMany({
    where: eq(comments.videoId, videoId),
    orderBy: desc(comments.createdAt),
    limit: MAX_COMMENTS,
    with: {
      user: { columns: { id: true, name: true, email: true, avatarUrl: true } },
    },
  })
  const all = newest.reverse()

  // Nest replies under their parent (top-level = parentId null).
  const topLevel = all.filter((c) => !c.parentId)
  const byParent = new Map<string, typeof all>()
  for (const c of all) {
    if (c.parentId) {
      const list = byParent.get(c.parentId) ?? []
      list.push(c)
      byParent.set(c.parentId, list)
    }
  }
  return topLevel.map((c) => ({ ...c, replies: byParent.get(c.id) ?? [] }))
}

export async function createVideo(data: {
  title: string
  videoUrl: string
  thumbnailUrl?: string | null | undefined
  duration?: number | null | undefined
  source?: VideoSource | undefined
  userId: string
  workspaceId: string
}) {
  const video = firstRow(
    await db
      .insert(videos)
      .values({
        title: data.title,
        videoUrl: data.videoUrl,
        thumbnailUrl: data.thumbnailUrl ?? null,
        duration: data.duration ?? null,
        source: data.source ?? 'bunny',
        userId: data.userId,
        workspaceId: data.workspaceId,
      })
      .returning(),
  )
  return video
}

export async function updateVideoTitle(id: string, title: string) {
  const video = firstRow(
    await db.update(videos).set({ title, updatedAt: new Date() }).where(eq(videos.id, id)).returning(),
  )
  return video
}

export async function updateVideoPin(id: string, data: { pinEnabled: boolean; pin: string | null }) {
  const video = firstRow(
    await db
      .update(videos)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(videos.id, id))
      .returning(),
  )
  return video
}

export async function updateVideo(
  id: string,
  data: {
    videoUrl?: string | undefined
    thumbnailUrl?: string | null | undefined
    duration?: number | null | undefined
    source?: VideoSource | undefined
    title?: string | undefined
    isPublic?: boolean | undefined
  },
) {
  const video = firstRow(
    await db
      .update(videos)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(videos.id, id))
      .returning(),
  )
  return video
}

export async function getPublicVideos() {
  return db.query.videos.findMany({
    // A PIN keeps a video out of search engines.
    where: and(eq(videos.isPublic, true), eq(videos.pinEnabled, false)),
    orderBy: desc(videos.updatedAt),
    limit: MAX_SITEMAP_VIDEOS,
    columns: { id: true, title: true, updatedAt: true },
  })
}

export async function deleteVideo(id: string) {
  await db.delete(videos).where(eq(videos.id, id))
}

export async function recordVideoView(data: {
  videoId: string
  userId?: string | null | undefined
  sessionId?: string | null | undefined
}) {
  // De-duplicate: a given user/session only counts once per video.
  if (data.userId || data.sessionId) {
    const existing = await db.query.videoViews.findFirst({
      where: (view, { eq, and }) =>
        and(
          eq(view.videoId, data.videoId),
          data.userId ? eq(view.userId, data.userId) : eq(view.sessionId, data.sessionId ?? ''),
        ),
    })
    if (existing) return existing
  }

  const [view] = await db
    .insert(videoViews)
    .values({
      videoId: data.videoId,
      userId: data.userId ?? null,
      sessionId: data.sessionId ?? null,
    })
    .returning()
  return view
}
