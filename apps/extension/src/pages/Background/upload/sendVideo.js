// Sends one video to the web app. The server's host rejects request bodies
// over 4.5 MB, so anything larger goes up in parts:
//   POST /api/upload/init -> PUT /api/upload/part (one per part) -> POST /api/upload/complete
// Those three wrap their answer as { success, data }. The single-request
// POST /api/upload does not. See docs/api-contract.md.

export const PART_BYTES = 4 * 1024 * 1024;

const PARTS_AT_ONCE = 3;
const MAX_ATTEMPTS = 5;
const REQUEST_TIMEOUT_MS = 3 * 60 * 1000;
const COMPLETE_TIMEOUT_MS = 10 * 60 * 1000;

export class UploadError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "UploadError";
    // 0 means that no answer arrived.
    this.status = status;
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const canRetry = (status) =>
  status === 0 || status === 408 || status === 429 || status >= 500;

const readError = async (res) => {
  const body = await res.json().catch(() => null);
  const message =
    typeof body?.error === "string" ? body.error : body?.error?.message;
  return new UploadError(message || `Upload failed (${res.status})`, res.status);
};

/**
 * @param {{ baseUrl: string, token: string, file: Blob, fileName: string,
 *   title: string, durationSeconds: number | null, retryDelayMs?: number }} options
 * @returns {Promise<{ url: string, video: object }>}
 */
export const sendVideo = async ({
  baseUrl,
  token,
  file,
  fileName,
  title,
  durationSeconds,
  retryDelayMs = 1000,
}) => {
  const attempt = async (path, init, timeoutMs) => {
    let res;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers: { ...init.headers, Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      throw new UploadError(String(err?.message || err), 0);
    }
    if (!res.ok) throw await readError(res);
    return res.json();
  };

  const request = async (path, init, timeoutMs = REQUEST_TIMEOUT_MS) => {
    for (let tries = 1; ; tries += 1) {
      try {
        return await attempt(path, init, timeoutMs);
      } catch (err) {
        if (tries === MAX_ATTEMPTS || !canRetry(err.status)) throw err;
        await wait(retryDelayMs * 2 ** (tries - 1));
      }
    }
  };

  const json = (body) => ({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (file.size <= PART_BYTES) {
    const form = new FormData();
    form.append("video", file, fileName);
    form.append("title", title);
    if (durationSeconds != null) {
      form.append("duration", String(durationSeconds));
    }
    // One try only. A repeat after a lost answer would save the video twice.
    const { url, video } = await attempt(
      "/api/upload",
      { method: "POST", body: form },
      REQUEST_TIMEOUT_MS,
    );
    return { url, video };
  }

  const { data: session } = await request(
    "/api/upload/init",
    json({ filename: fileName, contentType: file.type || undefined }),
  );

  try {
    const query = new URLSearchParams({
      uploadId: session.uploadId,
      key: session.key,
      pathname: session.pathname,
    });
    const partCount = Math.ceil(file.size / PART_BYTES);
    const parts = new Array(partCount);
    let next = 0;

    const sendParts = async () => {
      while (next < partCount) {
        const index = next;
        next += 1;
        const start = index * PART_BYTES;
        const { data } = await request(
          `/api/upload/part?${query}&partNumber=${index + 1}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/octet-stream" },
            body: file.slice(start, start + PART_BYTES),
          },
        );
        parts[index] = data.part;
      }
    };
    await Promise.all(Array.from({ length: PARTS_AT_ONCE }, sendParts));

    const { data } = await attempt(
      "/api/upload/complete",
      json({
        ...session,
        parts,
        title,
        duration: durationSeconds,
      }),
      COMPLETE_TIMEOUT_MS,
    );
    return { url: data.url, video: data.video };
  } catch (err) {
    // Best effort: remove the parts that did arrive.
    void attempt(
      `/api/upload/part?uploadId=${encodeURIComponent(session.uploadId)}`,
      { method: "DELETE" },
      REQUEST_TIMEOUT_MS,
    ).catch(() => {});
    throw err;
  }
};
