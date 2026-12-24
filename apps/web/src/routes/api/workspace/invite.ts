import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "#/features/accounts/session";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/workspace/invite")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const user = await getCurrentUser();
          if (!user) {
            return fail("Unauthorized", "UNAUTHORIZED", 401);
          }
          if (!user.activeWorkspaceId) {
            return fail("No active workspace", "NOT_FOUND", 404);
          }

          const invite = await WorkspaceService.createInvite(user.id, user.activeWorkspaceId);
          return ok(invite, 201);
        } catch (error) {
          return handleApiError(error, "POST /api/workspace/invite");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
