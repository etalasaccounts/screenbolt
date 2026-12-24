import { getCurrentUser } from "#/features/accounts/session";
import { DeviceService } from "#/features/devices/device.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return fail("Unauthorized", "UNAUTHORIZED", 401);
    }
    const devices = await DeviceService.getDeviceTokens(user.id);
    return ok(devices);
  } catch (error) {
    return handleApiError(error, "GET /api/devices");
  }
}
