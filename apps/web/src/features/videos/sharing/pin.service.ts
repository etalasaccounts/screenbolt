import { randomInt } from "crypto";

import { getVideo, updateVideoPin } from "#/features/videos/videos.queries.server";
import { ApiError } from "#/shared/http/errors";

function generatePin(): string {
  return String(randomInt(100000, 1000000));
}

export class PinService {
  static async setPin(userId: string, videoId: string, enabled: boolean) {
    const video = await getVideo(videoId);
    if (!video) throw new ApiError("Video not found", 404, "NOT_FOUND");
    if (video.userId !== userId) throw new ApiError("Forbidden", 403, "FORBIDDEN");

    const pin = enabled ? generatePin() : null;
    return updateVideoPin(videoId, { pinEnabled: enabled, pin });
  }
}
