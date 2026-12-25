import { ALL_FORMATS, BlobSource, Input, type InputAudioTrack, type InputVideoTrack } from 'mediabunny'

/** A recording that this browser can read. */
export interface OpenRecording {
  blob: Blob
  seconds: number
  width: number
  height: number
  video: InputVideoTrack
  audio: InputAudioTrack | null
  close: () => void
}

/** Null when this browser cannot read the video. */
export async function openRecording(blob: Blob): Promise<OpenRecording | null> {
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS })
  const close = () => input.dispose()
  if (!(await input.canRead())) {
    close()
    return null
  }
  const video = await input.getPrimaryVideoTrack()
  if (!video || !(await video.canDecode())) {
    close()
    return null
  }
  const audio = await input.getPrimaryAudioTrack()
  return {
    blob,
    // Measured from the frames. A recording that the browser made does not always say how long it is.
    seconds: await input.computeDuration(),
    width: await video.getDisplayWidth(),
    height: await video.getDisplayHeight(),
    video,
    audio: audio && (await audio.canDecode()) ? audio : null,
    close,
  }
}
