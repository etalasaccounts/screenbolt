// MediaRecorder WebM blobs don't carry a duration in their header, which
// breaks seeking in <video> until it's patched in. Adapted from
// apps/extension's fixWebmDurationOffThread.js, minus its worker/blob-URL
// fallback dance — that existed to route around MV3 extension_pages CSP
// (worker-src forbids blob:), which doesn't apply to a normal web page.
// See docs/specs/06-web-recording.md.

/** Loads what `fixWebmBlobDuration` needs. Call it when a recording starts, so that nothing has to load at the end. */
export function loadWebmFix() {
  return import('fix-webm-duration')
}

/** Answers with the recording as it was when that fails: it plays, but seeking may be off. */
export async function fixWebmBlobDuration(blob: Blob, durationMs: number): Promise<Blob> {
  if (blob.type && !blob.type.includes('webm')) return blob
  try {
    const { default: fixWebmDuration } = await loadWebmFix()
    return await fixWebmDuration(blob, durationMs, { logger: false })
  } catch {
    return blob
  }
}
