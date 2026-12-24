import { getCurrentUser } from "#/features/accounts/session";
import { CloudService } from "#/features/cloud-storage/cloud.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return fail("Unauthorized", "UNAUTHORIZED", 401);
    }
    const config = await CloudService.getCloudConnections(user.id);
    return ok(config);
  } catch (error) {
    return handleApiError(error, "GET /api/cloud-config");
  }
}
