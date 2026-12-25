import { WEB_APP_URL } from "../webApp/config.js";

const FREE_LIMITS = { maxDurationSeconds: 300, fullEditing: false };

// Stop a little before the limit. The recorder needs a moment to finish, and
// the server refuses a video that is even one second too long.
const STOP_EARLY_MS = 1500;

/**
 * Reads the plan limits of the person this browser is connected to.
 *
 * @param {string|null} token - the device token, or null when not connected
 * @returns {Promise<{maxDurationSeconds: number|null, fullEditing: boolean}|null>} null in
 *   maxDurationSeconds means no limit. The whole result is null when the
 *   server could not be reached, so the caller can keep the last known limits.
 */
export async function fetchPlanLimits(token, appBaseUrl = WEB_APP_URL) {
  if (!token) return FREE_LIMITS;
  try {
    const res = await fetch(`${appBaseUrl}/api/billing/plan`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const body = await res.json();
    const limits = body?.data?.limits;
    const limit = limits?.maxDurationSeconds;
    if (limit !== null && typeof limit !== "number") return null;
    return { maxDurationSeconds: limit, fullEditing: limits.fullEditing !== false };
  } catch {
    return null;
  }
}

/**
 * How long the recording may still run, in milliseconds. Paused time does not
 * count. Infinity means no limit, or no recording that has started.
 */
export function remainingRecordingMs(
  { planLimits, recordingStartTime, paused, pausedAt, totalPausedMs },
  now,
) {
  const { maxDurationSeconds } = planLimits ?? FREE_LIMITS;
  const startedAt = Number(recordingStartTime);
  if (maxDurationSeconds === null || !startedAt) return Infinity;

  const pausedNow = paused && pausedAt ? now - Number(pausedAt) : 0;
  const recorded = now - startedAt - (Number(totalPausedMs) || 0) - pausedNow;
  return maxDurationSeconds * 1000 - STOP_EARLY_MS - recorded;
}
