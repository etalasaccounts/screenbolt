import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react'

import { PlayIcon } from '#/shared/ui/icons.tsx'
import { PlayerControls } from './player-controls.tsx'
import { FailedOverlay, PlayerOverlay, WaitingOverlay } from './player-overlay.tsx'
import { usePlayback } from './use-playback.ts'

/** A video that was just uploaded may take a while before it plays. */
const PROCESSING_TIME = 15 * 60 * 1000
const RETRY_AFTER = 5000
const HIDE_CONTROLS_AFTER = 2500

interface VideoPlayerProps {
  src: string
  poster: string | null
  title: string
  /** Seconds, for a file that does not say how long it is. */
  duration: number | null
  createdAt: Date
  /** Stands on the video when it is over. `replay` plays it again. */
  renderEnd: ((replay: () => void) => ReactNode) | null
}

export function VideoPlayer({ src, poster, title, duration, createdAt, renderEnd }: VideoPlayerProps) {
  const frameRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const playback = usePlayback(videoRef, duration ?? 0)
  const [hasStarted, setStarted] = useState(false)
  const [isIdle, setIdle] = useState(false)
  const [moves, setMoves] = useState(0)
  const [isProcessing, setProcessing] = useState(!src)
  const { isPlaying, status } = playback

  // biome-ignore lint/correctness/useExhaustiveDependencies: Every move starts the wait again.
  useEffect(() => {
    setIdle(false)
    if (!isPlaying) return
    const timer = setTimeout(() => setIdle(true), HIDE_CONTROLS_AFTER)
    return () => clearTimeout(timer)
  }, [isPlaying, moves])

  useEffect(() => {
    if (status === 'failed') setProcessing(Date.now() - createdAt.getTime() < PROCESSING_TIME)
  }, [status, createdAt])

  useEffect(() => {
    if (!isProcessing || !src) return
    const timer = setInterval(() => videoRef.current?.load(), RETRY_AFTER)
    return () => clearInterval(timer)
  }, [isProcessing, src])

  function play() {
    // The status already says when the browser cannot play it.
    videoRef.current?.play().catch(() => {})
  }

  function toggle() {
    if (isPlaying) videoRef.current?.pause()
    else play()
  }

  function retry() {
    const video = videoRef.current
    if (!video) return
    const { currentTime } = video
    video.load()
    video.currentTime = currentTime
    play()
  }

  function openFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      return
    }
    const video = videoRef.current
    // An iPhone only fills the screen with the video itself.
    if (frameRef.current?.requestFullscreen) void frameRef.current.requestFullscreen()
    else if (video && 'webkitEnterFullscreen' in video && typeof video.webkitEnterFullscreen === 'function') {
      video.webkitEnterFullscreen()
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    setMoves((count) => count + 1)
    // A button or the slider already does something with the key.
    if (event.target !== event.currentTarget && event.target !== videoRef.current) return
    const video = videoRef.current
    if (!video) return
    if (event.key === ' ' || event.key === 'k') toggle()
    else if (event.key === 'ArrowLeft') video.currentTime -= 5
    else if (event.key === 'ArrowRight') video.currentTime += 5
    else if (event.key === 'f') openFullscreen()
    else if (event.key === 'm') video.muted = !video.muted
    else return
    event.preventDefault()
  }

  const isOver = status === 'ended' && renderEnd !== null

  return (
    <section
      ref={frameRef}
      aria-label={title}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: The keys of the player work while it has the focus.
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={() => setMoves((count) => count + 1)}
      onPointerDown={() => setMoves((count) => count + 1)}
      className={`bg-ink focus-visible:ring-cobalt relative aspect-video overflow-hidden rounded-[20px] outline-none focus-visible:ring-2 md:rounded-[28px] [&:fullscreen]:rounded-none ${isPlaying && isIdle ? 'cursor-none' : ''}`}
    >
      {/* biome-ignore lint/a11y/useMediaCaption: Recordings have no captions yet. */}
      <video
        ref={videoRef}
        src={src || undefined}
        poster={poster ?? undefined}
        playsInline
        preload="metadata"
        title={title}
        onClick={toggle}
        onLoadedMetadata={() => setProcessing(false)}
        onPlay={() => {
          if (!hasStarted) window.umami?.track('video-played')
          setStarted(true)
        }}
        className="size-full object-contain"
      />
      {isProcessing && <WaitingOverlay text="Almost ready" />}
      {!isProcessing && status === 'failed' && <FailedOverlay onRetry={retry} />}
      {!isProcessing && status === 'loading' && <WaitingOverlay />}
      {status === 'stalled' && <WaitingOverlay text="Catching up" />}
      {isOver && <PlayerOverlay>{renderEnd(play)}</PlayerOverlay>}
      {!isProcessing && !isPlaying && status !== 'failed' && !isOver && (
        <button
          type="button"
          aria-label="Play"
          tabIndex={-1}
          onClick={play}
          className="bg-cobalt absolute top-1/2 left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-white shadow-[0_0_0_6px_rgb(255_255_255/.7)] md:size-[84px]"
        >
          <PlayIcon width={30} height={30} />
        </button>
      )}
      {!isProcessing && status !== 'failed' && (
        <PlayerControls
          playback={playback}
          videoRef={videoRef}
          isHidden={isPlaying && isIdle}
          onToggle={toggle}
          onFullscreen={openFullscreen}
        />
      )}
    </section>
  )
}
