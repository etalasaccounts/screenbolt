import { createFileRoute } from "@tanstack/react-router";
import { getCookie } from "@tanstack/react-start/server";
import { z } from "zod";

import { getCurrentUser } from "#/features/accounts/session";
import { canOpenVideo } from "#/features/videos/sharing/video-access";
import { VideoService } from "#/features/videos/video.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { countExternalViewers } from "#/features/videos/video";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  videoUrl: z.string().url("Invalid video URL").optional(),
  thumbnailUrl: z.string().url("Invalid thumbnail URL").optional().nullable(),
  duration: z.number().nonnegative().optional().nullable(),
  source: z.enum(["local", "bunny", "drive", "dropbox"]).optional(),
  isPublic: z.boolean().optional(),
});

function serialize(
  video: Record<string, unknown> & {
    userId?: string;
    videoViews?: Array<{ userId: string | null; viewedAt: Date }>;
  },
) {
  return {
    id: video.id,
    title: video.title,
    videoUrl: video.videoUrl,
    thumbnailUrl: video.thumbnailUrl,
    duration: video.duration,
    source: video.source,
    isPublic: video.isPublic,
    createdAt: video.createdAt,
    updatedAt: video.updatedAt,
    // Owner excluded, so the count means "other people who watched".
    views: video.videoViews ? countExternalViewers(video.videoViews, video.userId ?? "") : 0,
    user: video.user,
    workspace: video.workspace,
    comments: video.comments,
  };
}

export const Route = createFileRoute("/api/videos/$id/")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        try {
          const { id } = params;
          const includeComments = new URL(request.url).searchParams.get("includeComments") === "true";

          const video = includeComments ? await VideoService.getVideoWithComments(id) : await VideoService.getVideo(id);
          if (!video) return fail("Video not found", "NOT_FOUND", 404);

          const user = await getCurrentUser();
          if (!canOpenVideo(video, user?.id, getCookie)) {
            return fail("This video needs a PIN", "PIN_REQUIRED", 403);
          }

          return ok(serialize(video));
        } catch (error) {
          return handleApiError(error, "GET /api/videos/[id]");
        }
      },
      PUT: async ({ request, params }) => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const { id } = params;
          const existing = await VideoService.getVideo(id);
          if (!existing) return fail("Video not found", "NOT_FOUND", 404);
          if (existing.user.id !== user.id) return fail("Forbidden", "FORBIDDEN", 403);

          const body = await request.json();
          const parsed = updateSchema.safeParse(body);
          if (!parsed.success) {
            return fail("Validation error", "VALIDATION_ERROR", 400);
          }

          const video = await VideoService.updateVideo(id, parsed.data);

          return ok(serialize(video));
        } catch (error) {
          return handleApiError(error, "PUT /api/videos/[id]");
        }
      },
      DELETE: async ({ params }) => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const { id } = params;
          const existing = await VideoService.getVideo(id);
          if (!existing) return fail("Video not found", "NOT_FOUND", 404);
          if (existing.user.id !== user.id) return fail("Forbidden", "FORBIDDEN", 403);

          await VideoService.deleteVideo(id);
          return ok(null);
        } catch (error) {
          return handleApiError(error, "DELETE /api/videos/[id]");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
