import { getCurrentUser } from "#/features/accounts/session";
import { CloudOAuthService } from "#/features/cloud-storage/cloud-oauth.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

    await CloudOAuthService.disconnectDropbox(user.id);

    return ok(null);
  } catch (error) {
    return handleApiError(error, "POST /api/auth/dropbox/disconnect");
  }
}
