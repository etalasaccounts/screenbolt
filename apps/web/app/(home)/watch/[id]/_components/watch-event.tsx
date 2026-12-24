"use client";

import { useEffect } from "react";

/** Tells analytics once that someone other than the owner opened the page. */
export function WatchEvent({ hasPin }: { hasPin: boolean }) {
  useEffect(() => {
    window.umami?.track("video-viewed", { has_pin: hasPin });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
