import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "#/features/accounts/session";
import { CloudService } from "#/features/cloud-storage/cloud.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/integrations/status")({
  server: {
    handlers: {
      /**
       * Returns whether each cloud provider is configured (app credentials present)
       * and connected (the current user has an access token).
       */
      GET: async () => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const config = await CloudService.getCloudConnections(user.id);
          return ok(config);
        } catch (error) {
          return handleApiError(error, "GET /api/integrations/status");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
