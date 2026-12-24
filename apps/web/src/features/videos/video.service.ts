/**
 * VideoService - Business logic for video operations.
 *
 * Handles video CRUD, comments, exports, and view tracking.
 * Delegates database operations to videos.queries.server.ts and comments.queries.server.ts.
 */

import {
  getVideos,
  getVideo,
  getVideoWithComments,
  getCommentsForVideo,
  getPublicVideos,
  createVideo as dbCreateVideo,
  updateVideo as dbUpdateVideo,
  updateVideoTitle as dbUpdateVideoTitle,
  deleteVideo as dbDeleteVideo,
  recordVideoView,
} from './videos.queries.server';
import { createComment as dbCreateComment } from './comments.queries.server';
import {
  generateVideoTitleWithTimestamp,
  calculateTimeSaved,
  countExternalViewers,
} from './video';

export class VideoService {
  /**
   * List all videos in a workspace, serialized for API response, plus the
   * workspace's time-saved estimate (see src/features/videos/video.ts for the formula).
   */
  static async listVideos(workspaceId: string) {
    const videos = await getVideos(workspaceId);

    return {
      videos: videos.map((v) => ({
        id: v.id,
        title: v.title,
        videoUrl: v.videoUrl,
        thumbnailUrl: v.thumbnailUrl,
        duration: v.duration,
        source: v.source,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
        // Owner excluded: "12 views" should mean twelve other people, not
        // eleven plus you re-opening your own recording.
        views: countExternalViewers(v.videoViews, v.userId),
        user: v.user,
        workspace: v.workspace,
      })),
      timeSaved: calculateTimeSaved(videos),
    };
  }

  /**
   * Get video by ID (no ownership check - public endpoint).
   */
  static async getVideo(videoId: string) {
    return getVideo(videoId);
  }

  /**
   * Get video with comments by ID.
   */
  static async getVideoWithComments(videoId: string) {
    return getVideoWithComments(videoId);
  }

  /**
   * Get comments for a video.
   */
  static async getCommentsForVideo(videoId: string) {
    return getCommentsForVideo(videoId);
  }

  /**
   * List videos the owner has flagged as public, for sitemap generation.
   */
  static async listPublicVideos() {
    return getPublicVideos();
  }

  /**
   * Create a new video.
   * If no title is provided, generates a default title with the current timestamp.
   */
  static async createVideo(data: {
    title?: string | undefined;
    videoUrl: string;
    thumbnailUrl?: string | null | undefined;
    duration?: number | null | undefined;
    source?: 'local' | 'bunny' | 'drive' | 'dropbox' | undefined;
    userId: string;
    workspaceId: string;
  }) {
    const title = data.title || generateVideoTitleWithTimestamp();
    return dbCreateVideo({ ...data, title });
  }

  /**
   * Update video metadata.
   * Caller must verify ownership before calling.
   */
  static async updateVideo(
    videoId: string,
    data: {
      title?: string | undefined;
      videoUrl?: string | undefined;
      thumbnailUrl?: string | null | undefined;
      duration?: number | null | undefined;
      source?: 'local' | 'bunny' | 'drive' | 'dropbox' | undefined;
    },
  ) {
    // Route optimization: if only title is being updated, use the optimized method
    if (data.title && Object.keys(data).length === 1) {
      return dbUpdateVideoTitle(videoId, data.title);
    }

    return dbUpdateVideo(videoId, data);
  }

  /**
   * Delete video.
   * Caller must verify ownership before calling.
   */
  static async deleteVideo(videoId: string) {
    await dbDeleteVideo(videoId);
  }

  /**
   * Add comment to video (no ownership check needed).
   */
  static async addComment(videoId: string, userId: string, content: string, parentId?: string | null) {
    // Verify video exists
    const video = await getVideo(videoId);
    if (!video) return null;

    return dbCreateComment({
      content,
      videoId,
      userId,
      parentId: parentId ?? null,
    });
  }

  /**
   * Record a video view.
   */
  static async recordVideoView(data: {
    videoId: string;
    userId?: string | null | undefined;
    sessionId?: string | null | undefined;
  }) {
    return recordVideoView(data);
  }

}
