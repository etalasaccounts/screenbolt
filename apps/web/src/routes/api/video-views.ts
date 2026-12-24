import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { randomUUID } from "crypto";

import { getCurrentUser } from "#/features/accounts/session";
import { VideoService } from "#/features/videos/video.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const viewSchema = z.object({
  videoId: z.string().min(1),
  sessionId: z.string().optional().nullable(),
});

export const Route = createFileRoute("/api/video-views")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await getCurrentUser();

          const body = await request.json();

          let sessionId = body.sessionId ?? null;
          if (!body.sessionId) {
            sessionId = randomUUID();
          }

          const parsed = viewSchema.safeParse({
            videoId: body.videoId,
            sessionId,
          });

          if (!parsed.success) {
            return fail("Validation error", "VALIDATION_ERROR", 400);
          }

          const view = await VideoService.recordVideoView({ ...parsed.data, userId: user?.id ?? null });
          return ok(view, 201);
        } catch (error) {
          return handleApiError(error, "POST /api/video-views");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
