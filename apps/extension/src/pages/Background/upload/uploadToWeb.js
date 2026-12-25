// Uploads a finished recording to apps/web using the device-pairing bearer
// token (see ../pairing/pairingClient.js and
// docs/specs/04-integration.md). Mirrors ../drive/handleSaveToDrive.js's
// shape (opfs-staged file preferred, base64 fallback, IndexedDB-chunks
// recovery fallback) so the editor's "Save" panel can offer this alongside
// Google Drive with the same request contract.
import { base64ToUint8Array } from "../utils/base64ToUint8Array";
import { sendMessageTab } from "../tabManagement";
import { chunksStore } from "../recording/chunkHandler";
import { diagEvent } from "../../utils/diagnosticLog";
import { getDeviceToken, DEVICE_TOKEN_KEY } from "../pairing/pairingClient";
import { WEB_APP_URL } from "../webApp/config";
import { sendVideo } from "./sendVideo";

const sanitizeTitle = (raw) => {
  let out = String(raw ?? "");
  out = out.replace(/[\x00-\x1f\x7f]/g, " ");
  out = out.replace(/\s+/g, " ").trim();
  return out || "Screenbolt Recording";
};

const classifyUploadError = (status) => {
  if (status === 0) return "upload-network";
  if (status === 400) return "upload-rejected";
  if (status === 401 || status === 403) return "upload-auth";
  if (status === 413) return "upload-too-large";
  if (status === 503) return "upload-not-configured";
  return "upload-generic";
};

const toSeconds = (duration) =>
  Number.isFinite(duration) && duration > 0 ? Math.round(duration) : null;

const uploadBlobToWeb = async (blob, fileName, { title, duration }) => {
  const token = await getDeviceToken();
  if (!token) {
    return {
      status: "ew",
      url: null,
      error: "Not paired with Screenbolt yet",
      errorCode: "not-paired",
    };
  }

  diagEvent("web-upload-start", { blobSize: blob.size, blobType: blob.type });

  try {
    const { url, video } = await sendVideo({
      baseUrl: WEB_APP_URL,
      token,
      file: blob,
      fileName,
      title: sanitizeTitle(title),
      durationSeconds: toSeconds(duration),
    });
    diagEvent("web-upload-ok", { videoId: video?.id || null });
    return { status: "ok", url: url || null, video: video || null };
  } catch (err) {
    const message = String(err?.message || err);
    const errorCode = classifyUploadError(err?.status);
    // The device token was revoked or expired on the server. Drop it, so the
    // next upload asks to connect again.
    if (errorCode === "upload-auth") {
      await chrome.storage.local.remove([DEVICE_TOKEN_KEY]);
    }
    diagEvent("web-upload-fail", {
      error: message.slice(0, 120),
      errorCode,
      status: err?.status ?? null,
    });
    return { status: "ew", url: null, error: message, errorCode };
  }
};

const uploadedToWeb = async () => {
  const { sandboxTab } = await chrome.storage.local.get(["sandboxTab"]);
  if (!sandboxTab) {
    console.warn("[Upload] uploadedToWeb: sandboxTab not set, cannot notify UI");
    return;
  }
  try {
    await sendMessageTab(sandboxTab, { type: "uploaded-to-web" });
  } catch (err) {
    console.warn("[Upload] uploadedToWeb: failed to notify sandbox tab:", err);
  }
};

// The editor stages exports into OPFS before handing off the filename here
// (see stageBlobToOpfs.js, shared with the Drive path -- its "drive-upload-"
// prefix is just that helper's naming, not Drive-specific). Always clean up
// the staged file once we're done with it, success or failure.
const removeStagedOpfsFile = async (name) => {
  if (!name) return;
  try {
    const dir = await navigator.storage.getDirectory();
    await dir.removeEntry(name).catch(() => {});
  } catch {}
};

export const handleUploadToWeb = async (request, fallback = false) => {
  try {
    let response;

    if (!fallback && request.opfsFileName) {
      const ext = request.isWebm ? ".webm" : ".mp4";
      const fileName = (request.title || "Screenbolt Recording") + ext;
      let opfsFile;
      try {
        const dir = await navigator.storage.getDirectory();
        const handle = await dir.getFileHandle(request.opfsFileName);
        opfsFile = await handle.getFile();
      } catch (err) {
        await removeStagedOpfsFile(request.opfsFileName);
        diagEvent("web-upload-fail", {
          error: `opfs-read: ${String(err?.message || err).slice(0, 90)}`,
          errorCode: "upload-generic",
        });
        return {
          status: "ew",
          url: null,
          error: "Could not read the staged recording",
          errorCode: "upload-generic",
        };
      }
      try {
        response = await uploadBlobToWeb(opfsFile, fileName, request);
      } finally {
        await removeStagedOpfsFile(request.opfsFileName);
      }
    } else if (!fallback) {
      const blob = base64ToUint8Array(request.base64);
      const ext = request.isWebm ? ".webm" : ".mp4";
      const fileName = (request.title || "Screenbolt Recording") + ext;
      response = await uploadBlobToWeb(blob, fileName, request);
    } else {
      // viewer/recovery mode: rebuild blob from IndexedDB chunks, same as
      // handleSaveToDrive's fallback path.
      const chunks = [];
      await chunksStore.iterate((value) => chunks.push(value));

      if (chunks.length === 0) {
        console.error("[Upload] web_upload_failed: no chunks in IndexedDB");
        return { status: "ew", url: null, error: "No recording data found", errorCode: "upload-generic" };
      }

      chunks.sort((a, b) => {
        const ta = a.timestamp ?? a.index ?? 0;
        const tb = b.timestamp ?? b.index ?? 0;
        return ta - tb;
      });

      const parts = chunks.map((c) =>
        c.chunk instanceof Blob ? c.chunk : new Blob([c.chunk]),
      );
      const blob = new Blob(parts, { type: "video/webm" });
      const fileName = (request.title || "Screenbolt Recording") + ".webm";
      response = await uploadBlobToWeb(blob, fileName, request);
    }

    if (response.status === "ok") {
      await uploadedToWeb();
    }
    return response;
  } catch (err) {
    console.error("[Upload] handleUploadToWeb failed:", err);
    diagEvent("web-upload-fail", {
      error: String(err?.message || err).slice(0, 120),
      errorCode: "upload-generic",
    });
    return { status: "ew", url: null, error: err?.message || String(err), errorCode: "upload-generic" };
  }
};
