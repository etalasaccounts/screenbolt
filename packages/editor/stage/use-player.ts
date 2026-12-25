import { useCallback, useEffect, useRef, useState } from 'react'

/** The video element of the stage, and the controls that the panels below it share. */
export function usePlayer(blob: Blob | null) {
  const video = useRef<HTMLVideoElement>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [isPlaying, setPlaying] = useState(false)
  const [isBroken, setBroken] = useState(false)

  useEffect(() => {
    if (!blob) return
    const next = URL.createObjectURL(blob)
    setUrl(next)
    setPlaying(false)
    setBroken(false)
    return () => URL.revokeObjectURL(next)
  }, [blob])

  const toggle = useCallback(() => {
    const element = video.current
    if (!element) return
    if (element.paused) element.play().catch(() => setPlaying(false))
    else element.pause()
  }, [])

  const seek = useCallback((seconds: number) => {
    if (video.current && Number.isFinite(seconds)) video.current.currentTime = seconds
  }, [])

  return { video, url, isPlaying, setPlaying, isBroken, setBroken, toggle, seek }
}

export type Player = ReturnType<typeof usePlayer>

/** The time that is on screen. Only what shows the time uses it, because it changes with every frame. */
export function usePlayTime({ video, url }: Player): number {
  const [time, setTime] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: A new video starts at zero.
  useEffect(() => {
    let frame = 0
    const read = () => {
      setTime(video.current?.currentTime ?? 0)
      frame = requestAnimationFrame(read)
    }
    read()
    return () => cancelAnimationFrame(frame)
  }, [video, url])

  return time
}
