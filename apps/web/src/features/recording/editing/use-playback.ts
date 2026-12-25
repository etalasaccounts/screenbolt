import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'

import { type Edit, isInside, keptParts, lengthOf, type Range, toRecordingTime, toResultTime } from './edit.ts'
import { LOUDNESS_UNDER_MUSIC, type Music } from './mix-result.ts'

interface PlaybackOptions {
  video: RefObject<HTMLVideoElement | null>
  recordingSeconds: number
  edit: Edit
  music: Music | null
}

/** Plays the recording as if it was already edited: it jumps over the cuts and is silent where it was muted. */
export function usePlayback({ video, recordingSeconds, edit, music }: PlaybackOptions) {
  const [seconds, setSeconds] = useState(0)
  const [isPlaying, setPlaying] = useState(false)
  const playMusic = useMusicPlayer(music)

  const seek = useCallback(
    (resultSeconds: number) => {
      const parts = keptParts(edit.cuts, recordingSeconds)
      const target = Math.min(Math.max(resultSeconds, 0), lengthOf(parts))
      if (video.current) video.current.currentTime = toRecordingTime(parts, target)
      setSeconds(target)
      if (isPlaying) playMusic(target)
    },
    [video, edit.cuts, recordingSeconds, isPlaying, playMusic],
  )

  // Every change of the edit moves the picture to a moment that is still there.
  const shownSeconds = useRef(0)
  shownSeconds.current = seconds
  const previousCuts = useRef(edit.cuts)
  useEffect(() => {
    if (previousCuts.current === edit.cuts || !video.current) return
    const recordingTime = toRecordingTime(keptParts(previousCuts.current, recordingSeconds), shownSeconds.current)
    previousCuts.current = edit.cuts
    seek(toResultTime(keptParts(edit.cuts, recordingSeconds), recordingTime))
  }, [edit.cuts, recordingSeconds, seek, video])

  useEffect(() => {
    const element = video.current
    if (!element || !isPlaying) return
    const parts = keptParts(edit.cuts, recordingSeconds)
    let frame = 0
    const follow = () => {
      const next = nextMoment(parts, element.currentTime)
      if (next === null || element.ended) {
        setSeconds(lengthOf(parts))
        setPlaying(false)
        return
      }
      if (next !== element.currentTime && !element.seeking) element.currentTime = next
      element.volume = music ? LOUDNESS_UNDER_MUSIC : 1
      element.muted = music?.isAlone === true || isInside(edit.mutes, element.currentTime)
      setSeconds(toResultTime(parts, element.currentTime))
      frame = requestAnimationFrame(follow)
    }
    element.play().then(
      () => {
        frame = requestAnimationFrame(follow)
      },
      () => setPlaying(false),
    )
    playMusic(shownSeconds.current)
    return () => {
      cancelAnimationFrame(frame)
      element.pause()
      playMusic(null)
    }
  }, [isPlaying, edit, recordingSeconds, music, video, playMusic])

  const toggle = useCallback(() => {
    if (!isPlaying && seconds >= lengthOf(keptParts(edit.cuts, recordingSeconds)) - 0.05) seek(0)
    setPlaying(!isPlaying)
  }, [isPlaying, seconds, edit.cuts, recordingSeconds, seek])

  return { seconds, isPlaying, toggle, seek, pause: useCallback(() => setPlaying(false), []) }
}

/** The same moment, or the start of the next part when it was cut out. Null after the last part. */
function nextMoment(parts: readonly Range[], recordingTime: number): number | null {
  const part = parts.find(({ end }) => recordingTime < end)
  return part ? Math.max(part.start, recordingTime) : null
}

/** Plays the added sound from a moment of the result. Null stops it. */
function useMusicPlayer(music: Music | null) {
  const context = useRef<AudioContext | null>(null)
  const playing = useRef<AudioBufferSourceNode | null>(null)

  useEffect(
    () => () => {
      void context.current?.close()
      context.current = null
    },
    [],
  )

  return useCallback(
    (fromSeconds: number | null) => {
      playing.current?.stop()
      playing.current = null
      if (!music || fromSeconds === null || fromSeconds >= music.sound.duration) return
      context.current ??= new AudioContext()
      const source = new AudioBufferSourceNode(context.current, { buffer: music.sound })
      const volume = new GainNode(context.current, { gain: music.volume })
      source.connect(volume).connect(context.current.destination)
      source.start(0, fromSeconds)
      playing.current = source
    },
    [music],
  )
}
