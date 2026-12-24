import { getCurrentUser } from "#/features/accounts/session";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { ok, handleApiError, fail } from "#/shared/http/api-response";

export async function GET() {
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
}
