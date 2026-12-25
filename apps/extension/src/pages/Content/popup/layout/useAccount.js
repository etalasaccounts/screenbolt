import { useCallback, useEffect, useState } from "react";

const send = (type, values = {}) =>
  chrome.runtime
    .sendMessage({ type, ...values })
    .catch(() => ({ ok: false, reason: "offline" }));

/**
 * The person's workspaces and websites. `state` is "loading", "ready",
 * "disconnected", "approving" (the other tab waits for a yes) or "offline".
 */
export const useAccount = () => {
  const [state, setState] = useState("loading");
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    const answer = await send("feedback-get-workspace");
    if (answer?.ok) {
      setAccount(answer.data);
      setState("ready");
      return;
    }
    const pairing = await send("get-pairing-state");
    const isApproving =
      !pairing?.hasToken && ["starting", "pending"].includes(pairing?.status);
    if (isApproving) setState("approving");
    else setState(answer?.reason === "offline" ? "offline" : "disconnected");
  }, []);

  useEffect(() => {
    void load();
    // The background saves the token when the person says yes in the other tab.
    const onChange = (changes, area) => {
      if (
        area === "local" &&
        (changes.screenboltDeviceToken || changes.screenboltPairing)
      ) {
        void load();
      }
    };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, [load]);

  /** Runs one change, and loads the new situation when it worked. */
  const change = async (type, values) => {
    setError(null);
    const answer = await send(type, values);
    if (answer?.ok) {
      await load();
      return;
    }
    if (answer?.reason === "refused" && answer.message) setError(answer.message);
    else setState(answer?.reason === "disconnected" ? "disconnected" : "offline");
  };

  return {
    state,
    account,
    error,
    retry: load,
    connect: () => send("start-pairing"),
    switchWorkspace: (workspaceId) =>
      change("feedback-switch-workspace", { workspaceId }),
    addWebsite: (address) => change("feedback-add-website", { address }),
  };
};
