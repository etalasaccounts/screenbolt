import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "#/features/accounts/session";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/workspace/members/$userId")({
  server: {
    handlers: {
      DELETE: async ({ params }) => {
        try {
          const user = await getCurrentUser();
          if (!user) {
            return fail("Unauthorized", "UNAUTHORIZED", 401);
          }

          if (!user.activeWorkspaceId) {
            return fail("No active workspace", "NOT_FOUND", 404);
          }

          const { userId } = params;

          const result = await WorkspaceService.removeMember(user.id, user.activeWorkspaceId, userId);
          return ok(result);
        } catch (error) {
          return handleApiError(error, "DELETE /api/workspace/members/[userId]");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
