// Captures a cover frame for an already-uploaded recording and saves it as the
// video's thumbnail. Reuses the existing endpoints: POST /api/upload-thumbnail
// stores the image, PUT /api/videos/[id] (owner-only) points the video at it.
// Best-effort: returns false on any failure, never throws.
import { apiFetch, apiPut } from "#/shared/http/api-fetch";
import { captureThumbnail } from "#/shared/upload/capture-thumbnail";

export async function backfillThumbnail(videoId: string, videoUrl: string): Promise<boolean> {
  try {
    const blob = await captureThumbnail(videoUrl);
    if (!blob) return false;

    const form = new FormData();
    form.append("thumbnail", new File([blob], "thumbnail.jpg", { type: "image/jpeg" }));
    const { url } = await apiFetch<{ url: string }>("/api/upload-thumbnail", { method: "POST", body: form });

    await apiPut(`/api/videos/${videoId}`, { thumbnailUrl: url });
    return true;
  } catch {
    return false;
  }
}
