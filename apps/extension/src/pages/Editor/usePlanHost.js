import { useEffect, useState } from "react";
import { extensionHost } from "@screenbolt/editor/host";
import { getDeviceToken } from "../Background/pairing/pairingClient";
import { fetchPlanLimits } from "../Background/recording/recordingLimits";
import { WEB_APP_URL } from "../Background/webApp/config";

const openPlans = () =>
  window.open(`${WEB_APP_URL}/d/settings/billing`, "_blank");

/**
 * Tells the editor whether the person's plan can crop, cut and add audio.
 * Asks again when they come back to this tab, because they can change plan in
 * another one. Without an answer from the server, the last known plan counts.
 */
export function usePlanHost() {
  const [fullEditing, setFullEditing] = useState(true);

  useEffect(() => {
    const check = async () => {
      const latest = await fetchPlanLimits(await getDeviceToken());
      if (latest) await chrome.storage.local.set({ planLimits: latest });
      const { planLimits } = await chrome.storage.local.get(["planLimits"]);
      setFullEditing(planLimits?.fullEditing !== false);
    };
    const checkQuietly = () => void check().catch(() => {});
    checkQuietly();
    window.addEventListener("focus", checkQuietly);
    return () => window.removeEventListener("focus", checkQuietly);
  }, []);

  return { ...extensionHost, openPlans: fullEditing ? null : openPlans };
}
