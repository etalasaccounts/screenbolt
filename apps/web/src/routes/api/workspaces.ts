import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "#/features/accounts/session";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/workspaces")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const user = await getCurrentUser();
          if (!user) {
            return fail("Unauthorized", "UNAUTHORIZED", 401);
          }
          const workspaces = await WorkspaceService.getWorkspacesForUser(user.id);
          return ok({ workspaces });
        } catch (error) {
          return handleApiError(error, "GET /api/workspaces");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
