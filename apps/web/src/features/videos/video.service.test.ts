/**
 * Tests for VideoService.
 *
 * Tests verify video CRUD operations, title generation, view tracking, and
 * data transformation (especially views count calculation).
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mock the database modules
vi.mock('./videos.queries.server.ts', () => ({
  countVideos: vi.fn(),
  getTimeSaved: vi.fn(),
  getVideos: vi.fn(),
  getVideo: vi.fn(),
  getVideoWithComments: vi.fn(),
  getCommentsForVideo: vi.fn(),
  createVideo: vi.fn(),
  updateVideo: vi.fn(),
  updateVideoTitle: vi.fn(),
  deleteVideo: vi.fn(),
  recordVideoView: vi.fn(),
}))

vi.mock('./comments.queries.server.ts', () => ({
  createComment: vi.fn(),
}))

// Mock only the title generator; countExternalViewers and calculateTimeSaved are
// pure domain logic and are exercised for real.
vi.mock('./video.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./video.ts')>()),
  generateVideoTitleWithTimestamp: vi.fn(() => 'Recording 2024-01-01 12:00:00'),
}))

import { createComment } from './comments.queries.server.ts'
import { VideoService } from './video.service.ts'
import { generateVideoTitleWithTimestamp } from './video.ts'
import {
  countVideos,
  createVideo,
  deleteVideo,
  getCommentsForVideo,
  getTimeSaved,
  getVideo,
  getVideos,
  getVideoWithComments,
  recordVideoView,
  updateVideo,
  updateVideoTitle,
} from './videos.queries.server.ts'

const mockGetVideos = vi.mocked(getVideos)
const mockGetVideo = vi.mocked(getVideo)
const mockGetVideoWithComments = vi.mocked(getVideoWithComments)
const mockGetCommentsForVideo = vi.mocked(getCommentsForVideo)
const mockCreateVideo = vi.mocked(createVideo)
const mockUpdateVideo = vi.mocked(updateVideo)
const mockUpdateVideoTitle = vi.mocked(updateVideoTitle)
const mockDeleteVideo = vi.mocked(deleteVideo)
const mockRecordVideoView = vi.mocked(recordVideoView)
const mockCreateComment = vi.mocked(createComment)
const mockGenerateVideoTitleWithTimestamp = vi.mocked(generateVideoTitleWithTimestamp)

describe('VideoService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('listVideos', () => {
    const video = { id: 'v-1', title: 'Demo', views: 3, createdAtMicros: '1700000000000001' }

    it('returns a page, the size of the workspace and the time saved', async () => {
      mockGetVideos.mockResolvedValueOnce({ videos: [video], hasMore: false } as any)
      vi.mocked(countVideos).mockResolvedValueOnce(1)
      vi.mocked(getTimeSaved).mockResolvedValueOnce({ seconds: 600, videoCount: 1 })

      expect(await VideoService.listVideos('ws-1')).toEqual({
        videos: [{ id: 'v-1', title: 'Demo', views: 3 }],
        nextCursor: null,
        total: 1,
        timeSaved: { seconds: 600, videoCount: 1, windowDays: 90 },
      })
    })

    it('points to the next page after the last video', async () => {
      mockGetVideos.mockResolvedValueOnce({ videos: [video], hasMore: true } as any)
      const after = { createdAtMicros: '1800000000000000', id: 'v-0' }

      expect((await VideoService.listVideos('ws-1', { after, search: 'demo' })).nextCursor).toBe('1700000000000001_v-1')
      expect(mockGetVideos).toHaveBeenCalledWith('ws-1', { limit: 60, after, search: 'demo' })
    })
  })

  describe('getVideo', () => {
    it('returns video by ID', async () => {
      const mockVideo = {
        id: 'v-1',
        title: 'Test Video',
      }
      mockGetVideo.mockResolvedValueOnce(mockVideo as any)

      const result = await VideoService.getVideo('v-1')

      expect(result).toEqual(mockVideo)
    })

    it('returns null if video not found', async () => {
      mockGetVideo.mockResolvedValueOnce(null)

      const result = await VideoService.getVideo('v-999')

      expect(result).toBeNull()
    })
  })

  describe('getVideoWithComments', () => {
    it('returns video with comments', async () => {
      const mockVideo = {
        id: 'v-1',
        title: 'Test Video',
        comments: [
          { id: 'c-1', content: 'Great video!' },
          { id: 'c-2', content: 'Very helpful' },
        ],
      }
      mockGetVideoWithComments.mockResolvedValueOnce(mockVideo as any)

      const result = await VideoService.getVideoWithComments('v-1')

      expect(result).toEqual(mockVideo)
    })
  })

  describe('getCommentsForVideo', () => {
    it('returns comments for a video', async () => {
      const mockComments = [
        { id: 'c-1', content: 'Comment 1' },
        { id: 'c-2', content: 'Comment 2' },
      ]
      mockGetCommentsForVideo.mockResolvedValueOnce(mockComments as any)

      const result = await VideoService.getCommentsForVideo('v-1')

      expect(result).toEqual(mockComments)
    })
  })

  describe('createVideo', () => {
    it('creates video with provided title', async () => {
      const mockVideo = {
        id: 'v-1',
        title: 'My Video',
        videoUrl: 'https://example.com/video.mp4',
        userId: 'user-1',
        workspaceId: 'ws-1',
      }
      mockCreateVideo.mockResolvedValueOnce(mockVideo as any)

      const result = await VideoService.createVideo({
        title: 'My Video',
        videoUrl: 'https://example.com/video.mp4',
        userId: 'user-1',
        workspaceId: 'ws-1',
      })

      expect(result).toEqual(mockVideo)
      expect(mockCreateVideo).toHaveBeenCalledWith({
        title: 'My Video',
        videoUrl: 'https://example.com/video.mp4',
        userId: 'user-1',
        workspaceId: 'ws-1',
      })
    })

    it('generates default title when not provided', async () => {
      const mockVideo = {
        id: 'v-1',
        title: 'Recording 2024-01-01 12:00:00',
        videoUrl: 'https://example.com/video.mp4',
        userId: 'user-1',
        workspaceId: 'ws-1',
      }
      mockCreateVideo.mockResolvedValueOnce(mockVideo as any)

      await VideoService.createVideo({
        videoUrl: 'https://example.com/video.mp4',
        userId: 'user-1',
        workspaceId: 'ws-1',
      })

      expect(mockGenerateVideoTitleWithTimestamp).toHaveBeenCalled()
      expect(mockCreateVideo).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Recording 2024-01-01 12:00:00',
        }),
      )
    })

    it('passes through all optional fields', async () => {
      const mockVideo = {
        id: 'v-1',
        title: 'Video',
        videoUrl: 'https://example.com/video.mp4',
        thumbnailUrl: 'https://example.com/thumb.jpg',
        duration: 120,
        source: 'drive',
        userId: 'user-1',
        workspaceId: 'ws-1',
      }
      mockCreateVideo.mockResolvedValueOnce(mockVideo as any)

      await VideoService.createVideo({
        title: 'Video',
        videoUrl: 'https://example.com/video.mp4',
        thumbnailUrl: 'https://example.com/thumb.jpg',
        duration: 120,
        source: 'drive',
        userId: 'user-1',
        workspaceId: 'ws-1',
      })

      expect(mockCreateVideo).toHaveBeenCalledWith({
        title: 'Video',
        videoUrl: 'https://example.com/video.mp4',
        thumbnailUrl: 'https://example.com/thumb.jpg',
        duration: 120,
        source: 'drive',
        userId: 'user-1',
        workspaceId: 'ws-1',
      })
    })
  })

  describe('updateVideo', () => {
    it('uses optimized updateVideoTitle when only title changes', async () => {
      mockUpdateVideoTitle.mockResolvedValueOnce({
        id: 'v-1',
        title: 'New Title',
      } as any)

      await VideoService.updateVideo('v-1', { title: 'New Title' })

      expect(mockUpdateVideoTitle).toHaveBeenCalledWith('v-1', 'New Title')
      expect(mockUpdateVideo).not.toHaveBeenCalled()
    })

    it('uses full updateVideo when multiple fields change', async () => {
      mockUpdateVideo.mockResolvedValueOnce({
        id: 'v-1',
        title: 'New Title',
        videoUrl: 'https://new.com/video.mp4',
      } as any)

      await VideoService.updateVideo('v-1', {
        title: 'New Title',
        videoUrl: 'https://new.com/video.mp4',
      })

      expect(mockUpdateVideo).toHaveBeenCalledWith('v-1', {
        title: 'New Title',
        videoUrl: 'https://new.com/video.mp4',
      })
      expect(mockUpdateVideoTitle).not.toHaveBeenCalled()
    })

    it('uses full updateVideo when non-title field changes alone', async () => {
      mockUpdateVideo.mockResolvedValueOnce({
        id: 'v-1',
        duration: 180,
      } as any)

      await VideoService.updateVideo('v-1', { duration: 180 })

      expect(mockUpdateVideo).toHaveBeenCalledWith('v-1', { duration: 180 })
      expect(mockUpdateVideoTitle).not.toHaveBeenCalled()
    })
  })

  describe('deleteVideo', () => {
    it('deletes video', async () => {
      mockDeleteVideo.mockResolvedValueOnce(undefined)

      await VideoService.deleteVideo('v-1')

      expect(mockDeleteVideo).toHaveBeenCalledWith('v-1')
    })
  })

  describe('addComment', () => {
    it('adds comment to existing video', async () => {
      mockGetVideo.mockResolvedValueOnce({ id: 'v-1' } as any)
      mockCreateComment.mockResolvedValueOnce({
        id: 'c-1',
        content: 'Great video!',
        videoId: 'v-1',
        userId: 'user-1',
      } as any)

      const result = await VideoService.addComment('v-1', 'user-1', 'Great video!')

      expect(result).toEqual({
        id: 'c-1',
        content: 'Great video!',
        videoId: 'v-1',
        userId: 'user-1',
      })
    })

    it('returns null if video not found', async () => {
      mockGetVideo.mockResolvedValueOnce(null)

      const result = await VideoService.addComment('v-999', 'user-1', 'Comment')

      expect(result).toBeNull()
      expect(mockCreateComment).not.toHaveBeenCalled()
    })

    it('adds reply comment with parentId', async () => {
      mockGetVideo.mockResolvedValueOnce({ id: 'v-1' } as any)
      mockCreateComment.mockResolvedValueOnce({
        id: 'c-2',
        content: 'Great point!',
        videoId: 'v-1',
        userId: 'user-2',
        parentId: 'c-1',
      } as any)

      await VideoService.addComment('v-1', 'user-2', 'Great point!', 'c-1')

      expect(mockCreateComment).toHaveBeenCalledWith({
        content: 'Great point!',
        videoId: 'v-1',
        userId: 'user-2',
        parentId: 'c-1',
      })
    })

    it('converts undefined parentId to null', async () => {
      mockGetVideo.mockResolvedValueOnce({ id: 'v-1' } as any)
      mockCreateComment.mockResolvedValueOnce({
        id: 'c-1',
        content: 'Comment',
        videoId: 'v-1',
        userId: 'user-1',
        parentId: null,
      } as any)

      await VideoService.addComment('v-1', 'user-1', 'Comment', undefined)

      expect(mockCreateComment).toHaveBeenCalledWith({
        content: 'Comment',
        videoId: 'v-1',
        userId: 'user-1',
        parentId: null,
      })
    })
  })

  describe('recordVideoView', () => {
    it('records a video view', async () => {
      mockRecordVideoView.mockResolvedValueOnce({ id: 'view-1' } as any)

      const result = await VideoService.recordVideoView({
        videoId: 'v-1',
        userId: 'user-1',
        sessionId: 'session-1',
      })

      expect(result).toEqual({ id: 'view-1' })
      expect(mockRecordVideoView).toHaveBeenCalledWith({
        videoId: 'v-1',
        userId: 'user-1',
        sessionId: 'session-1',
      })
    })

    it('records view with anonymous user', async () => {
      mockRecordVideoView.mockResolvedValueOnce({ id: 'view-1' } as any)

      await VideoService.recordVideoView({
        videoId: 'v-1',
        userId: null,
        sessionId: 'session-1',
      })

      expect(mockRecordVideoView).toHaveBeenCalledWith({
        videoId: 'v-1',
        userId: null,
        sessionId: 'session-1',
      })
    })
  })
})
