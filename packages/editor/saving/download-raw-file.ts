import type { EditorState } from '../state/editor-state'

/** Saves the recording as it came from the recorder, before any edit. For when the editor fails. */
export async function downloadRawFile(state: EditorState) {
  const blob = state.rawBlob ?? state.originalBlob ?? state.blob
  if (!blob) {
    // The editor never got the recording. The file may still be on the disk.
    await state.downloadResolvedRecording(state.title, (status) => {
      if (status !== 'started' && status !== 'active') state.openToast?.('We found no recording to save', null, 6000)
    })
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `raw-recording.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`
  link.click()
  // The browser needs a moment to read the address.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
