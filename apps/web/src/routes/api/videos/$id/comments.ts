import { createFileRoute } from "@tanstack/react-router";
import { getCookie } from "@tanstack/react-start/server";
import { z } from "zod";

import { getCurrentUser } from "#/features/accounts/session";
import { canOpenVideo } from "#/features/videos/sharing/video-access";
import { VideoService } from "#/features/videos/video.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const commentSchema = z.object({
  content: z.string().min(1).max(2000),
  parentId: z.string().optional().nullable(),
});

export const Route = createFileRoute("/api/videos/$id/comments")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          const { id } = params;
          const [video, user] = await Promise.all([VideoService.getVideo(id), getCurrentUser()]);
          if (video && !canOpenVideo(video, user?.id, getCookie)) {
            return fail("This video needs a PIN", "PIN_REQUIRED", 403);
          }

          const comments = await VideoService.getCommentsForVideo(id);
          return ok(comments);
        } catch (error) {
          return handleApiError(error, "GET /api/videos/[id]/comments");
        }
      },
      POST: async ({ request, params }) => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const { id } = params;
          const body = await request.json();
          const parsed = commentSchema.safeParse(body);
          if (!parsed.success) {
            return fail("Invalid comment", "VALIDATION_ERROR", 400);
          }

          const video = await VideoService.getVideo(id);
          if (video && !canOpenVideo(video, user.id, getCookie)) {
            return fail("This video needs a PIN", "PIN_REQUIRED", 403);
          }

          const comment = await VideoService.addComment(id, user.id, parsed.data.content, parsed.data.parentId);
          if (!comment) {
            return fail("Video not found", "NOT_FOUND", 404);
          }

          return ok(comment, 201);
        } catch (error) {
          return handleApiError(error, "POST /api/videos/[id]/comments");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
