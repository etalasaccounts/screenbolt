// Website feedback: the team points at something on a website and types. The
// content script draws, and this part talks to the web app, because a page's
// own security policy can't stop a request from here. See docs/api-contract.md.

/** A picture of a retina screen is several megabytes, and the server refuses more than 3. */
const MAX_WIDTH = 1600;
const JPEG_QUALITY = 0.8;
const REQUEST_TIMEOUT_MS = 60 * 1000;

/**
 * @param {{ baseUrl: string, token: string | null }} connection
 * @param {string} path
 * @param {RequestInit} [init]
 * @returns {Promise<{ ok: true, data: any } | { ok: false, reason: "disconnected" | "offline" | "refused", message?: string }>}
 */
export const callWebApp = async ({ baseUrl, token }, path, init = {}) => {
  if (!token) return { ok: false, reason: "disconnected" };
  let res;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...init,
      // The token decides who this is, not the cookies of the browser.
      credentials: "omit",
      headers: { ...init.headers, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, reason: "offline" };
  }
  if (res.status === 401) return { ok: false, reason: "disconnected" };
  const body = await res.json().catch(() => null);
  if (res.ok && body?.success) return { ok: true, data: body.data };
  if (res.status >= 500) return { ok: false, reason: "offline" };
  return { ok: false, reason: "refused", message: body?.error?.message };
};

const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/** The workspaces of the person, the one this browser saves to, and the websites of all of them. */
export const getWorkspace = (connection) =>
  callWebApp(connection, "/api/extension/workspace");

export const switchWorkspace = (connection, workspaceId) =>
  callWebApp(connection, "/api/extension/workspace", json("PUT", { workspaceId }));

export const addWebsite = (connection, address) =>
  callWebApp(connection, "/api/websites", json("POST", { address }));

/** `screenshot` is a data URL, or null when Chrome gave no picture. */
export const sendComment = async (connection, { comment, screenshot }) => {
  const form = new FormData();
  form.append("comment", JSON.stringify(comment));
  if (screenshot) {
    const picture = await (await fetch(screenshot)).blob();
    form.append("screenshot", picture, "screenshot.jpg");
  }
  return callWebApp(connection, "/api/feedback-comments", {
    method: "POST",
    body: form,
  });
};

const toDataUrl = async (blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = "";
  // In pieces, because a function takes a limited number of arguments.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${blob.type};base64,${btoa(text)}`;
};

/** A picture of what the tab shows now, or null when Chrome refuses. */
export const captureTab = async (windowId) => {
  try {
    const full = await chrome.tabs.captureVisibleTab(windowId, {
      format: "jpeg",
      quality: 90,
    });
    const image = await createImageBitmap(await (await fetch(full)).blob());
    const scale = Math.min(1, MAX_WIDTH / image.width);
    const canvas = new OffscreenCanvas(
      Math.round(image.width * scale),
      Math.round(image.height * scale),
    );
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return await toDataUrl(
      await canvas.convertToBlob({ type: "image/jpeg", quality: JPEG_QUALITY }),
    );
  } catch (err) {
    console.warn("[Screenbolt][Feedback] no picture of the tab:", err);
    return null;
  }
};
