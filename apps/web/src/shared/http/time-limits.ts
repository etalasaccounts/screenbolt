/**
 * Time limits for calls to vendors. Without one, a vendor that stops answering
 * keeps the request open until Vercel ends the function, and the user sees no
 * proper error. The limit covers the answer's body too.
 */

/** A question with a short answer, such as a token or a payment status. */
export const VENDOR_CALL_TIMEOUT_MS = 15_000;

/** One part of an upload. Vercel ends /api/upload/part after 60 seconds. */
export const PART_TRANSFER_TIMEOUT_MS = 50_000;

/** A whole video. Vercel ends /api/upload/complete after 300 seconds. */
export const VIDEO_TRANSFER_TIMEOUT_MS = 270_000;
