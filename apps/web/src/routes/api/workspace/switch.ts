import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { getCurrentUser } from "#/features/accounts/session";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const switchSchema = z.object({ workspaceId: z.string().min(1) });

export const Route = createFileRoute("/api/workspace/switch")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await getCurrentUser();
          if (!user) {
            return fail("Unauthorized", "UNAUTHORIZED", 401);
          }

          const body = await request.json();
          const parsed = switchSchema.safeParse(body);
          if (!parsed.success) {
            return fail("workspaceId is required", "VALIDATION_ERROR", 400);
          }

          const result = await WorkspaceService.switchWorkspace(user.id, parsed.data.workspaceId);
          return ok({ workspaceId: result.id });
        } catch (error) {
          return handleApiError(error, "POST /api/workspace/switch");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
