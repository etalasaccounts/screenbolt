import { z } from "zod";
import { VideoService } from "#/features/videos/video.service";
import { ok, fail, handleApiError } from "#/shared/http/api-response";
import { PIN_COOKIE_OPTIONS, pinCookieName, pinCookieValue } from "#/features/videos/sharing/video-access";

const schema = z.object({ pin: z.string() });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return fail("Invalid request body", "BAD_REQUEST", 400);

    const video = await VideoService.getVideo(id);
    if (!video) return fail("Not found", "NOT_FOUND", 404);
    if (!video.pinEnabled || !video.pin) return ok({}, 200);
    if (video.pin !== parsed.data.pin)
      return fail("Incorrect PIN", "INCORRECT_PIN", 401);

    const response = ok({}, 200);
    response.cookies.set(pinCookieName(video.id), pinCookieValue(video), PIN_COOKIE_OPTIONS);
    return response;
  } catch (err) {
    return handleApiError(err, "POST /api/videos/[id]/pin/verify");
  }
}
