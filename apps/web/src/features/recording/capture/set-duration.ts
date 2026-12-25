const loadPackage = () => import('fix-webm-duration')

/** Loads the code for `setDuration` early, so that a recording can end without a connection. */
export async function prepareSetDuration(): Promise<void> {
  await loadPackage()
}

/** Browsers record WebM without its length, and players then cannot skip through it. This writes the length down. */
export async function setDuration(recording: Blob, milliseconds: number): Promise<Blob> {
  if (!recording.type.startsWith('video/webm')) return recording
  try {
    const { default: write } = await loadPackage()
    return await write(recording, milliseconds, { logger: false })
  } catch (error) {
    // A recording without its length still plays.
    console.error('The recording keeps no length', error)
    return recording
  }
}
