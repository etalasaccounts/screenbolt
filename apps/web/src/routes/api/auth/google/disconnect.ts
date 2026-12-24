import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "#/features/accounts/session";
import { CloudOAuthService } from "#/features/cloud-storage/cloud-oauth.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/auth/google/disconnect")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          await CloudOAuthService.disconnectGoogleDrive(user.id);

          return ok(null);
        } catch (error) {
          return handleApiError(error, "POST /api/auth/google/disconnect");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
