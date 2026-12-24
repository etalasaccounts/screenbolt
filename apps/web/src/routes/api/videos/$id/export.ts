import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { getCurrentUser } from "#/features/accounts/session";
import { ExportService } from "#/features/cloud-storage/export.service";
import { VideoService } from "#/features/videos/video.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const exportSchema = z.object({
  provider: z.enum(["drive", "dropbox"]),
});

export const Route = createFileRoute("/api/videos/$id/export")({
  server: {
    handlers: {
      /**
       * Saves a Screenbolt video to a connected cloud provider.
       *   POST /api/videos/[id]/export  { provider: "drive" | "dropbox" }
       */
      POST: async ({ request, params }) => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const { id } = params;

          const body = await request.json();
          const parsed = exportSchema.safeParse(body);
          if (!parsed.success) {
            return fail("provider must be 'drive' or 'dropbox'", "VALIDATION_ERROR", 400);
          }

          const result = await ExportService.exportVideo(await VideoService.getVideo(id), user.id, parsed.data.provider);
          return ok(result);
        } catch (error) {
          return handleApiError(error, "POST /api/videos/[id]/export");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
