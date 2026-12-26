/** MP4 first, because it plays everywhere. */
const FORMATS = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
]

/** The best format that this browser records. Undefined leaves the choice to the browser. */
export function chooseFormat(stream: MediaStream): string | undefined {
  return FORMATS.find(
    (format) =>
      MediaRecorder.isTypeSupported(format) && (format.startsWith('video/webm') || startsRecording(stream, format)),
  )
}

/** Some computers have no encoder for MP4. Their browser says that it records MP4, and fails at the start. */
function startsRecording(stream: MediaStream, mimeType: string): boolean {
  try {
    const recorder = new MediaRecorder(stream, { mimeType })
    recorder.start()
    recorder.stop()
    return true
  } catch {
    return false
  }
}
