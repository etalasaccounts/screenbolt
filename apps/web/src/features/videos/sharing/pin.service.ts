import { createHash, randomInt, randomUUID } from "crypto";

import { addPinAttempt, removePinAttempt } from "#/features/videos/sharing/pin-attempts.queries.server";
import { getVideo, updateVideoPin } from "#/features/videos/videos.queries.server";
import { ApiError, TooManyRequestsError } from "#/shared/http/errors";

const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_VISITOR = 10;
/** Stops someone who guesses from many addresses. High enough that a team can mistype. */
const MAX_ATTEMPTS_PER_VIDEO = 100;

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
  /** Compares a PIN. Each attempt counts before the comparison, so that parallel guesses count too. */
  static async isCorrectPin(video: { id: string; pin: string }, pin: string, address: string): Promise<boolean> {
    const visitor = createHash("sha256").update(`${video.id}:${address}`).digest("hex");
    const attemptId = randomUUID();
    const attempts = await addPinAttempt(video.id, visitor, attemptId, new Date(Date.now() + ATTEMPT_WINDOW_MS));
    const ownAttempts = attempts.filter((attempt) => attempt === visitor).length;
    if (ownAttempts > MAX_ATTEMPTS_PER_VISITOR || attempts.length > MAX_ATTEMPTS_PER_VIDEO) {
      await removePinAttempt(video.id, visitor, attemptId);
      throw new TooManyRequestsError("Too many attempts. Try again in 15 minutes.");
    }

    if (video.pin !== pin) return false;
    await removePinAttempt(video.id, visitor, attemptId);
    return true;
  }
}
