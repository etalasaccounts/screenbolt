import { mixAudioTracks } from './audio-mixer.ts'
import { fixWebmBlobDuration, loadWebmFix } from './fix-webm-duration.ts'
import { pickSupportedMimeType } from './mime-types.ts'

export interface Recorder {
  /** Milliseconds, without the pauses. */
  elapsed: () => number
  pause: () => void
  resume: () => void
  /** Null when the browser did not give any video. */
  stop: () => Promise<{ blob: Blob; seconds: number } | null>
}

interface RecorderOptions {
  video: MediaStreamTrack
  audio: MediaStreamTrack[]
  /** Runs about every second, also while the page is in the background. */
  onChunk: (chunk: Blob, elapsedMs: number) => void
}

/** Without the codecs: the editor compares the whole type. */
function containerOf(mimeType: string): string {
  return mimeType.replace(/;.*$/, '').trim() || 'video/webm'
}

function createMediaRecorder(stream: MediaStream): MediaRecorder {
  const mimeType = pickSupportedMimeType(stream)
  try {
    return new MediaRecorder(stream, mimeType ? { mimeType } : {})
  } catch {
    // Some browsers announce a type that they cannot record. Let them choose.
    return new MediaRecorder(stream)
  }
}

/** Records one video track with all sound mixed into one track. The caller stops the tracks. */
export function startRecorder({ video, audio, onChunk }: RecorderOptions): Recorder {
  // A failure shows up again in stop(), which then keeps the recording as it is.
  loadWebmFix().catch(() => {})

  const mixed = mixAudioTracks(audio)
  const recorder = createMediaRecorder(new MediaStream(mixed ? [video, mixed.track] : [video]))
  const chunks: Blob[] = []
  let before = 0
  let startedAt = performance.now()

  const elapsed = () => before + (recorder.state === 'recording' ? performance.now() - startedAt : 0)

  recorder.addEventListener('dataavailable', ({ data }) => {
    if (data.size === 0) return
    chunks.push(data)
    onChunk(data, elapsed())
  })
  recorder.start(1000)

  return {
    elapsed,
    pause() {
      if (recorder.state !== 'recording') return
      before = elapsed()
      recorder.pause()
    },
    resume() {
      if (recorder.state !== 'paused') return
      startedAt = performance.now()
      recorder.resume()
    },
    async stop() {
      const length = elapsed()
      if (recorder.state !== 'inactive') {
        const stopped = new Promise((resolve) => recorder.addEventListener('stop', resolve, { once: true }))
        recorder.stop()
        await stopped
      }
      mixed?.cleanup()
      if (chunks.length === 0) return null
      const blob = new Blob(chunks, { type: containerOf(recorder.mimeType) })
      return { blob: await fixWebmBlobDuration(blob, length), seconds: length / 1000 }
    },
  }
}
