/**
 * VideoService - Business logic for video operations.
 *
 * Handles video CRUD, comments, exports, and view tracking.
 * Delegates database operations to videos.queries.server.ts and comments.queries.server.ts.
 */

import { createComment as dbCreateComment, deleteOwnComment } from './comments.queries.server.ts'
import { formatVideoCursor, generateVideoTitleWithTimestamp, TIME_SAVED_WINDOW_DAYS } from './video.ts'
import {
  countVideos,
  createVideo as dbCreateVideo,
  deleteVideo as dbDeleteVideo,
  updateVideo as dbUpdateVideo,
  updateVideoTitle as dbUpdateVideoTitle,
  getCommentsForVideo,
  getPublicVideos,
  getTimeSaved,
  getVideo,
  getVideos,
  getVideoWithComments,
  recordVideoView,
  type VideoCursor,
} from './videos.queries.server.ts'

const VIDEOS_PER_PAGE = 60

export class VideoService {
  /**
   * One page of the videos in a workspace, newest first, with the number of
   * videos and the time saved in the whole workspace (see video.ts for the formula).
   * `search` looks in the titles and the names of the owners.
   */
  static async listVideos(
    workspaceId: string,
    { after, search }: { after?: VideoCursor | undefined; search?: string | undefined } = {},
  ) {
    const since = new Date(Date.now() - TIME_SAVED_WINDOW_DAYS * 24 * 60 * 60 * 1000)
    const [page, total, timeSaved] = await Promise.all([
      getVideos(workspaceId, { limit: VIDEOS_PER_PAGE, after, search }),
      countVideos(workspaceId),
      getTimeSaved(workspaceId, since),
    ])
    const last = page.videos.at(-1)

    return {
      videos: page.videos.map(({ createdAtMicros: _, ...video }) => video),
      nextCursor: page.hasMore && last ? formatVideoCursor(last) : null,
      total,
      timeSaved: { ...timeSaved, windowDays: TIME_SAVED_WINDOW_DAYS },
    }
  }

  /**
   * Get video by ID (no ownership check - public endpoint).
   */
  static async getVideo(videoId: string) {
    return getVideo(videoId)
  }

  /**
   * Get video with comments by ID.
   */
  static async getVideoWithComments(videoId: string) {
    return getVideoWithComments(videoId)
  }

  /**
   * Get comments for a video.
   */
  static async getCommentsForVideo(videoId: string) {
    return getCommentsForVideo(videoId)
  }

  /**
   * List videos the owner has flagged as public, for sitemap generation.
   */
  static async listPublicVideos() {
    return getPublicVideos()
  }

  /**
   * Create a new video.
   * If no title is provided, generates a default title with the current timestamp.
   */
  static async createVideo(data: {
    title?: string | undefined
    videoUrl: string
    thumbnailUrl?: string | null | undefined
    duration?: number | null | undefined
    source?: 'local' | 'bunny' | 'drive' | 'dropbox' | undefined
    userId: string
    workspaceId: string
  }) {
    const title = data.title || generateVideoTitleWithTimestamp()
    return dbCreateVideo({ ...data, title })
  }

  /**
   * Update video metadata.
   * Caller must verify ownership before calling.
   */
  static async updateVideo(
    videoId: string,
    data: {
      title?: string | undefined
      videoUrl?: string | undefined
      thumbnailUrl?: string | null | undefined
      duration?: number | null | undefined
      source?: 'local' | 'bunny' | 'drive' | 'dropbox' | undefined
    },
  ) {
    // Route optimization: if only title is being updated, use the optimized method
    if (data.title && Object.keys(data).length === 1) {
      return dbUpdateVideoTitle(videoId, data.title)
    }

    return dbUpdateVideo(videoId, data)
  }

  /**
   * Delete video.
   * Caller must verify ownership before calling.
   */
  static async deleteVideo(videoId: string) {
    await dbDeleteVideo(videoId)
  }

  /**
   * Add comment to video (no ownership check needed).
   */
  static async addComment(videoId: string, userId: string, content: string, parentId?: string | null) {
    // Verify video exists
    const video = await getVideo(videoId)
    if (!video) return null

    return dbCreateComment({
      content,
      videoId,
      userId,
      parentId: parentId ?? null,
    })
  }

  static async deleteComment(videoId: string, commentId: string, userId: string): Promise<boolean> {
    return deleteOwnComment(videoId, commentId, userId)
  }

  /**
   * Record a video view.
   */
  static async recordVideoView(data: {
    videoId: string
    userId?: string | null | undefined
    sessionId?: string | null | undefined
  }) {
    return recordVideoView(data)
  }
}
