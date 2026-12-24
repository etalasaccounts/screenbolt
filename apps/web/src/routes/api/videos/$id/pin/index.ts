import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getCurrentUser } from "#/features/accounts/session";
import { PinService } from "#/features/videos/sharing/pin.service";
import { ok, fail, handleApiError } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const schema = z.object({ enabled: z.boolean() });

export const Route = createFileRoute("/api/videos/$id/pin/")({
  server: {
    handlers: {
      PUT: async ({ request, params }) => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const { id } = params;
          const parsed = schema.safeParse(await request.json());
          if (!parsed.success) return fail("Invalid request body", "BAD_REQUEST", 400);

          const video = await PinService.setPin(user.id, id, parsed.data.enabled);
          return ok({ pin: video.pin, pinEnabled: video.pinEnabled }, 200);
        } catch (err) {
          return handleApiError(err, "PUT /api/videos/[id]/pin");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
