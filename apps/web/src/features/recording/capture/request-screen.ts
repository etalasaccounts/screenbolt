export function canRecordScreen(): boolean {
  return typeof navigator.mediaDevices?.getDisplayMedia === 'function'
}

/** Lets the person pick a tab, a window or a screen. Null when they closed that box. */
export async function requestScreen(): Promise<MediaStream | null> {
  try {
    // Asking for sound is what puts "Also share tab audio" in the box of Chrome.
    return await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') return null
    throw error
  }
}

export function stopStream(stream: MediaStream | null) {
  for (const track of stream?.getTracks() ?? []) track.stop()
}
