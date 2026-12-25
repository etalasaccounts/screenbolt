import { beforeEach, describe, expect, it } from 'vitest'

import { db } from '#/shared/db/client'
import { comments, videoViews } from '#/shared/db/schema'
import { addUser, addVideo, addWorkspace, emptyDatabase } from '#/shared/db/test-records'
import { createComment } from './comments.queries.server'
import { addPinAttempt, removePinAttempt } from './sharing/pin-attempts.queries.server'
import {
  createVideo,
  deleteVideo,
  getPublicVideos,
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

    expect((await getVideos(workspace.id)).map(({ title }) => title)).toEqual(['Later', 'Demo'])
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
