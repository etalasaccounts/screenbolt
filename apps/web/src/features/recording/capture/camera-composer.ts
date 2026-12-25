import { type CameraPosition, contain, cover, placeCamera, startPosition } from './camera-position.ts'

export interface CameraComposer {
  /** The screen with the camera on it. */
  track: MediaStreamTrack
  setVisible: (isVisible: boolean) => void
  setPosition: (position: CameraPosition) => void
  stop: () => void
}

async function play(stream: MediaStream): Promise<HTMLVideoElement> {
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.srcObject = stream
  await video.play()
  return video
}

/**
 * Draws the camera on the screen, because a tab, a window or a screen that is shared does not
 * contain it. The caller stops the streams that it passes in.
 */
export async function composeCamera(screen: MediaStream, camera: MediaStream): Promise<CameraComposer> {
  const [screenVideo, cameraVideo] = await Promise.all([play(screen), play(camera)])
  const canvas = document.createElement('canvas')
  // The size stays the same until the end, because an MP4 cannot change it halfway.
  canvas.width = screenVideo.videoWidth
  canvas.height = screenVideo.videoHeight
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('This browser cannot draw the camera on the screen')

  let isVisible = true
  let position = startPosition

  function draw(on: CanvasRenderingContext2D) {
    const { width, height } = canvas
    const place = contain(screenVideo.videoWidth, screenVideo.videoHeight, width, height)
    if (place.left > 0 || place.top > 0) on.fillRect(0, 0, width, height)
    on.drawImage(screenVideo, place.left, place.top, place.width, place.height)
    if (!isVisible) return

    const { size, left, top } = placeCamera(width, height, position)
    const radius = size / 2
    on.save()
    on.beginPath()
    on.arc(left + radius, top + radius, radius, 0, 2 * Math.PI)
    on.lineWidth = size * 0.06
    on.strokeStyle = '#fff'
    on.stroke()
    on.clip()
    const part = cover(cameraVideo.videoWidth, cameraVideo.videoHeight, 1)
    on.drawImage(cameraVideo, part.left, part.top, part.width, part.height, left, top, size, size)
    on.restore()
  }

  draw(context)
  const [track] = canvas.captureStream(30).getVideoTracks()
  if (!track) throw new Error('This browser cannot record a drawing')
  const ticks = new Worker(new URL('./tick.worker.ts', import.meta.url), { type: 'module' })
  ticks.onmessage = () => draw(context)

  return {
    track,
    setVisible(next) {
      isVisible = next
    },
    setPosition(next) {
      position = next
    },
    stop() {
      ticks.terminate()
      track.stop()
      screenVideo.srcObject = null
      cameraVideo.srcObject = null
    },
  }
}
