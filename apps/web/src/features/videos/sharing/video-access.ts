import { createHmac, timingSafeEqual } from "crypto";

/**
 * Who may open a video with a PIN: the owner, and visitors who entered the PIN.
 * A correct PIN is remembered in a signed cookie, so the server can check it
 * before it sends anything about the video. A new PIN makes old cookies invalid.
 */

type ProtectedVideo = { id: string; userId: string; pin: string | null; pinEnabled: boolean };

export const PIN_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

export function pinCookieName(videoId: string): string {
  return `video-pin-${videoId}`;
}

export function pinCookieValue(video: Pick<ProtectedVideo, "id" | "pin">): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return createHmac("sha256", secret).update(`video-pin:${video.id}:${video.pin}`).digest("hex");
}

export function canOpenVideo(
  video: ProtectedVideo,
  viewerId: string | undefined,
  readCookie: (name: string) => string | undefined,
): boolean {
  if (!video.pinEnabled || !video.pin) return true;
  if (viewerId === video.userId) return true;

  const cookie = Buffer.from(readCookie(pinCookieName(video.id)) ?? "");
  const expected = Buffer.from(pinCookieValue(video));
  return cookie.length === expected.length && timingSafeEqual(cookie, expected);
}
