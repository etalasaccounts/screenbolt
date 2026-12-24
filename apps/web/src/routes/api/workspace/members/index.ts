import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "#/features/accounts/session";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/workspace/members/")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const user = await getCurrentUser();
          if (!user) {
            return fail("Unauthorized", "UNAUTHORIZED", 401);
          }

          if (!user.activeWorkspaceId) {
            return fail("No active workspace", "NOT_FOUND", 404);
          }

          const result = await WorkspaceService.listMembers(user.id, user.activeWorkspaceId);
          return ok(result);
        } catch (error) {
          return handleApiError(error, "GET /api/workspace/members");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
