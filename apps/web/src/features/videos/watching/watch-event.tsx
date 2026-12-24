import { useEffect } from 'react'

/** Tells analytics once that someone other than the owner opened the page. */
export function WatchEvent({ hasPin }: { hasPin: boolean }) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: Runs only when the listed values change.
  useEffect(() => {
    window.umami?.track('video-viewed', { has_pin: hasPin })
  }, [])

  return null
}
