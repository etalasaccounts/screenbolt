import { type RefObject, useEffect, useState } from 'react'

export interface Playback {
  isPlaying: boolean
  /** Seconds. Zero until the browser knows it. */
  time: number
  duration: number
  isMuted: boolean
  speed: number
  /** `stalled` is when the internet is slower than the video. */
  status: 'idle' | 'loading' | 'ready' | 'stalled' | 'ended' | 'failed'
}

const events = [
  'play',
  'pause',
  'timeupdate',
  'durationchange',
  'loadstart',
  'loadeddata',
  'canplay',
  'waiting',
  'playing',
  'seeked',
  'ended',
  'error',
  'volumechange',
  'ratechange',
]

function statusOf(video: HTMLVideoElement, hasStarted: boolean): Playback['status'] {
  if (video.error) return 'failed'
  if (video.ended) return 'ended'
  if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return 'ready'
  if (video.paused) return 'idle'
  return hasStarted ? 'stalled' : 'loading'
}

/** Follows a <video>. It reads the element itself, which may have loaded or failed before this code did. */
export function usePlayback(ref: RefObject<HTMLVideoElement | null>, knownDuration: number): Playback {
  const [playback, setPlayback] = useState<Playback>({
    isPlaying: false,
    time: 0,
    duration: knownDuration,
    isMuted: false,
    speed: 1,
    status: 'idle',
  })

  useEffect(() => {
    const video = ref.current
    if (!video) return

    function read() {
      if (!video) return
      setPlayback({
        isPlaying: !video.paused && !video.ended,
        time: video.currentTime,
        // A recording without a length in its header reports Infinity.
        duration: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : knownDuration,
        isMuted: video.muted || video.volume === 0,
        speed: video.playbackRate,
        status: statusOf(video, video.currentTime > 0),
      })
    }
    read()
    for (const event of events) video.addEventListener(event, read)
    return () => {
      for (const event of events) video.removeEventListener(event, read)
    }
  }, [ref, knownDuration])

  return playback
}
