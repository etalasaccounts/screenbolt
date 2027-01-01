/**
 * Resolves when a popover or a `dialog` that just closed has faded out. Without a transition that is at once.
 *
 * Only its own transitions count. Something inside it, such as a spinner, may never stop.
 */
export async function waitForExit(element: Element): Promise<void> {
  await Promise.allSettled(element.getAnimations().map(({ finished }) => finished))
}
