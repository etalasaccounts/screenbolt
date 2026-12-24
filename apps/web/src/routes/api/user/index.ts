import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "#/features/accounts/session";
import { UserService } from "#/features/accounts/user.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/user/")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const user = await getCurrentUser();
          if (!user) {
            return fail("Unauthorized", "UNAUTHORIZED", 401);
          }
          const userData = await UserService.getCurrentUser(user.id);
          return ok(userData);
        } catch (error) {
          return handleApiError(error, "GET /api/user");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
