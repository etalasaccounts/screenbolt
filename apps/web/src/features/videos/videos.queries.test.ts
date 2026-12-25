import { sql } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'

import { db } from '#/shared/db/client'
import { comments, videoViews } from '#/shared/db/schema'
import { addUser, addVideo, addWorkspace, emptyDatabase } from '#/shared/db/test-records'
import { createComment, deleteOwnComment } from './comments.queries.server'
import { addPinAttempt, removePinAttempt } from './sharing/pin-attempts.queries.server'
import {
  countVideos,
  createVideo,
  deleteVideo,
  getPublicVideos,
  getTimeSaved,
  getVideo,
  getVideos,
  getVideoWithComments,
  recordVideoView,
  updateVideo,
  updateVideoPin,
  updateVideoTitle,
} from './videos.queries.server'

beforeEach(emptyDatabase)

async function addOwnedVideo() {
  const user = await addUser()
  const workspace = await addWorkspace(user.id)
  return { user, workspace, video: await addVideo(user.id, workspace.id) }
}

describe('videos', () => {
  it('lists the videos of one workspace, newest first', async () => {
    const { user, workspace } = await addOwnedVideo()
    const other = await addWorkspace(user.id)
    await addVideo(user.id, other.id, { title: 'Elsewhere' })
    await addVideo(user.id, workspace.id, { title: 'Later', createdAt: new Date(Date.now() + 1000) })

    const { videos, hasMore } = await getVideos(workspace.id, { limit: 10 })
    expect(videos.map(({ title }) => title)).toEqual(['Later', 'Demo'])
    expect(hasMore).toBe(false)
    expect(await countVideos(workspace.id)).toBe(2)
  })

  it('pages through every video once, also when they are equally old', async () => {
    const user = await addUser()
    const workspace = await addWorkspace(user.id)
    // The last three differ by less than a Date can show.
    for (const time of ['10:00:02', '10:00:01', '10:00:00.000300', '10:00:00.000200', '10:00:00.000200']) {
      const video = await addVideo(user.id, workspace.id)
      await db.execute(
        sql`update videos set created_at = ${`2026-01-01 ${time}+00`}::timestamptz where id = ${video.id}`,
      )
    }

    const seen: string[] = []
    let page = await getVideos(workspace.id, { limit: 2 })
    seen.push(...page.videos.map(({ id }) => id))
    while (page.hasMore) {
      page = await getVideos(workspace.id, { limit: 2, after: page.videos.at(-1) })
      seen.push(...page.videos.map(({ id }) => id))
    }
    expect(seen).toEqual((await getVideos(workspace.id, { limit: 10 })).videos.map(({ id }) => id))
    expect(new Set(seen).size).toBe(5)
  })

  it('finds videos by a part of the title or of the name of the maker', async () => {
    const { user, workspace } = await addOwnedVideo()
    const found = await addVideo(user.id, workspace.id, { title: 'Quarterly 100% plan' })
    const ids = async (search: string) =>
      (await getVideos(workspace.id, { limit: 10, search })).videos.map(({ id }) => id)

    expect(await ids('quarter')).toEqual([found.id])
    expect(await ids('100%')).toEqual([found.id])
    expect(await ids('%')).toEqual([found.id])
    expect(await ids('nothing like this')).toEqual([])
    expect(await ids(user.name ?? '')).toHaveLength(2)
  })

  it('counts the views of other people, and the time that they saved', async () => {
    const { user, workspace, video } = await addOwnedVideo()
    const viewer = await addUser()
    await updateVideo(video.id, { duration: 300 })
    const unwatched = await addVideo(user.id, workspace.id, { duration: 60, createdAt: new Date(0) })
    const noLength = await addVideo(user.id, workspace.id, { createdAt: new Date(1) })
    const old = new Date('2020-01-01')
    await db.insert(videoViews).values([
      { videoId: video.id, userId: user.id },
      { videoId: video.id, userId: viewer.id },
      { videoId: video.id, sessionId: 'visitor' },
      { videoId: video.id, sessionId: 'long-ago', viewedAt: old },
      { videoId: noLength.id, sessionId: 'visitor' },
    ])

    const { videos } = await getVideos(workspace.id, { limit: 10 })
    expect(videos.map(({ id, views }) => [id, views])).toEqual([
      [video.id, 3],
      [noLength.id, 1],
      [unwatched.id, 0],
    ])
    expect(await getTimeSaved(workspace.id, new Date('2021-01-01'))).toEqual({ seconds: 600, videoCount: 1 })
    expect(await getTimeSaved('unknown', old)).toEqual({ seconds: 0, videoCount: 0 })
  })

  it('creates a private video without a PIN', async () => {
    const { user, workspace } = await addOwnedVideo()
    const video = await createVideo({
      title: 'New',
      videoUrl: 'https://cdn.example.test/v.mp4',
      userId: user.id,
      workspaceId: workspace.id,
    })
    expect(video).toMatchObject({ source: 'bunny', isPublic: false, pinEnabled: false, pin: null })
  })

  it('changes only the fields that it gets', async () => {
    const { video } = await addOwnedVideo()
    await updateVideoTitle(video.id, 'Renamed')
    await updateVideoPin(video.id, { pinEnabled: true, pin: '123456' })
    await updateVideo(video.id, { duration: 12.5 })
    expect(await getVideo(video.id)).toMatchObject({
      title: 'Renamed',
      pin: '123456',
      pinEnabled: true,
      duration: 12.5,
      isPublic: false,
    })
    await expect(updateVideoTitle('unknown', 'Renamed')).rejects.toThrow()
  })

  it('lists only public videos for search engines', async () => {
    const { user, workspace } = await addOwnedVideo()
    const shared = await addVideo(user.id, workspace.id, { isPublic: true })
    expect((await getPublicVideos()).map(({ id }) => id)).toEqual([shared.id])

    await updateVideoPin(shared.id, { pinEnabled: true, pin: '123456' })
    expect(await getPublicVideos()).toEqual([])
  })

  it('deletes a video with its comments and views', async () => {
    const { user, video } = await addOwnedVideo()
    await createComment({ content: 'Nice', videoId: video.id, userId: user.id })
    await recordVideoView({ videoId: video.id, sessionId: 's-1' })
    await deleteVideo(video.id)

    expect(await getVideo(video.id)).toBeNull()
    expect(await db.select().from(comments)).toEqual([])
    expect(await db.select().from(videoViews)).toEqual([])
  })
})

describe('video views', () => {
  it('counts a visitor once for each video', async () => {
    const { user, workspace, video } = await addOwnedVideo()
    const viewer = await addUser()
    const second = await addVideo(user.id, workspace.id)
    for (const videoId of [video.id, video.id, second.id]) {
      await recordVideoView({ videoId, sessionId: 's-1' })
      await recordVideoView({ videoId, userId: viewer.id, sessionId: 's-2' })
    }
    expect((await getVideo(video.id))?.videoViews).toHaveLength(2)
    expect((await getVideo(second.id))?.videoViews).toHaveLength(2)
  })
})

describe('comments', () => {
  it('puts replies under the comment that they answer', async () => {
    const { user, video } = await addOwnedVideo()
    const comment = await createComment({ content: 'First', videoId: video.id, userId: user.id })
    await createComment({ content: 'Reply', videoId: video.id, userId: user.id, parentId: comment?.id ?? null })

    const found = await getVideoWithComments(video.id)
    expect(found?.comments.map(({ content, replies }) => [content, replies.map((reply) => reply.content)])).toEqual([
      ['First', ['Reply']],
    ])
    expect(await getVideoWithComments('unknown')).toBeNull()
  })

  it('lets people delete only their own comment, with its replies', async () => {
    const { user, video } = await addOwnedVideo()
    const stranger = await addUser()
    const comment = await createComment({ content: 'First', videoId: video.id, userId: user.id })
    const id = comment?.id ?? ''
    await createComment({ content: 'Reply', videoId: video.id, userId: stranger.id, parentId: id })

    expect(await deleteOwnComment(video.id, id, stranger.id)).toBe(false)
    expect(await db.$count(comments)).toBe(2)
    expect(await deleteOwnComment(video.id, id, user.id)).toBe(true)
    expect(await db.$count(comments)).toBe(0)
  })
})

describe('PIN attempts', () => {
  const soon = new Date(Date.now() + 60_000)

  it('returns the attempts for one video that still count', async () => {
    await addPinAttempt('v-1', 'visitor-a', '1', new Date(Date.now() - 1000))
    await addPinAttempt('v-2', 'visitor-a', '2', soon)
    await addPinAttempt('v-1', 'visitor-a', '3', soon)
    expect((await addPinAttempt('v-1', 'visitor-b', '4', soon)).sort()).toEqual(['visitor-a', 'visitor-b'])
  })

  it('forgets an attempt that was right', async () => {
    await addPinAttempt('v-1', 'visitor-a', '1', soon)
    await removePinAttempt('v-1', 'visitor-a', '1')
    expect(await addPinAttempt('v-1', 'visitor-a', '2', soon)).toEqual(['visitor-a'])
  })
})
