import { useCallback, useEffect, useRef, useState } from 'react'

import { type CameraComposer, composeCamera } from './capture/camera-composer.ts'
import type { CameraPosition } from './capture/camera-position.ts'
import { type Recorder, startRecorder } from './capture/recorder.ts'
import { requestScreen, stopStream } from './capture/request-screen.ts'
import type { Take } from './recording-request.ts'
import { keepRecording, type Safety } from './saving/unsaved-recordings.ts'

export type StopReason = 'person' | 'limit' | 'unshared'

/** A little before the limit, because the last second of video still has to come in. */
const LIMIT_MARGIN_MS = 500

interface Sources {
  screen: MediaStream | null
  camera: MediaStream | null
  microphone: MediaStream | null
}

interface SessionOptions {
  viewerId: string
  maxSeconds: number | null
  onStopped: (take: Take | null, reason: StopReason, recordingId: string) => void
}

/** The shared screen and the recording that runs. The camera and the microphone belong to the panel. */
export function useRecordingSession({ viewerId, maxSeconds, onStopped }: SessionOptions) {
  const [screen, setScreen] = useState<MediaStream | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [isPaused, setPaused] = useState(false)
  const screenRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<Recorder | null>(null)
  const composerRef = useRef<CameraComposer | null>(null)
  const safetyRef = useRef<Safety | null>(null)

  const releaseSources = useCallback(() => {
    composerRef.current?.stop()
    composerRef.current = null
    stopStream(screenRef.current)
    screenRef.current = null
    setScreen(null)
  }, [])

  /** Ends the recording, and hands it over with the reason. */
  const stop = useCallback(
    async (reason: StopReason) => {
      const recorder = recorderRef.current
      if (!recorder) return
      // Stopping twice, for example at the limit and by hand, must not hand it over twice.
      recorderRef.current = null
      const take = await recorder.stop()
      releaseSources()
      onStopped(take, reason, safetyRef.current?.id ?? '')
    },
    [releaseSources, onStopped],
  )
  const stopRef = useRef(stop)
  stopRef.current = stop

  /** Answers false when the person closed the box of the browser. */
  const shareScreen = useCallback(async (): Promise<boolean> => {
    if (screenRef.current?.active) return true
    const stream = await requestScreen()
    if (!stream) return false
    screenRef.current = stream
    setScreen(stream)
    stream.getVideoTracks()[0]?.addEventListener('ended', () => {
      // The person pressed "Stop sharing" in the browser.
      if (recorderRef.current) void stopRef.current('unshared')
      else releaseSources()
    })
    return true
  }, [releaseSources])

  const begin = useCallback(
    async (sources: Sources) => {
      const picture = sources.screen ?? sources.camera
      if (!picture) throw new Error('There is nothing to record')
      if (sources.screen && sources.camera) {
        composerRef.current = await composeCamera(sources.screen, sources.camera)
      }
      const video = composerRef.current?.track ?? picture.getVideoTracks()[0]
      if (!video) throw new Error('The picture stopped before the recording began')

      const safety = keepRecording(viewerId)
      safetyRef.current = safety
      const limit = maxSeconds === null ? Number.POSITIVE_INFINITY : maxSeconds * 1000 - LIMIT_MARGIN_MS
      recorderRef.current = startRecorder({
        video,
        audio: [...(sources.screen?.getAudioTracks() ?? []), ...(sources.microphone?.getAudioTracks() ?? [])],
        onChunk(chunk, elapsed) {
          safety.add(chunk, elapsed)
          // Here as well as in the timer below, which the browser slows down in the background.
          if (elapsed >= limit) void stopRef.current('limit')
        },
      })
      setElapsedMs(0)
      setPaused(false)
    },
    [viewerId, maxSeconds],
  )

  const pause = useCallback(() => {
    recorderRef.current?.pause()
    setPaused(true)
  }, [])

  const resume = useCallback(() => {
    recorderRef.current?.resume()
    setPaused(false)
  }, [])

  /** Stops everything without handing it over. Answers with the id of what was recorded. */
  const discard = useCallback(async (): Promise<string | null> => {
    const recorder = recorderRef.current
    recorderRef.current = null
    await recorder?.stop()
    releaseSources()
    safetyRef.current?.release()
    return safetyRef.current?.id ?? null
  }, [releaseSources])

  useEffect(() => {
    const timer = setInterval(() => {
      const recorder = recorderRef.current
      if (!recorder) return
      setElapsedMs(recorder.elapsed())
      if (maxSeconds !== null && recorder.elapsed() >= maxSeconds * 1000 - LIMIT_MARGIN_MS)
        void stopRef.current('limit')
    }, 250)
    return () => clearInterval(timer)
  }, [maxSeconds])

  // Otherwise the browser keeps showing that the screen is shared.
  useEffect(
    () => () => {
      void recorderRef.current?.stop()
      composerRef.current?.stop()
      stopStream(screenRef.current)
      safetyRef.current?.release()
    },
    [],
  )

  return {
    screen,
    elapsedMs,
    isPaused,
    shareScreen,
    stopSharing: releaseSources,
    begin,
    pause,
    resume,
    stop,
    discard,
    setCameraVisible: (isVisible: boolean) => composerRef.current?.setVisible(isVisible),
    setCameraPosition: (position: CameraPosition) => composerRef.current?.setPosition(position),
  }
}

export type RecordingSession = ReturnType<typeof useRecordingSession>
