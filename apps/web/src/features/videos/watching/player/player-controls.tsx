import type { CSSProperties, RefObject } from 'react'

import { formatDuration } from '#/shared/format.ts'
import { PauseIcon, PlayIcon } from '#/shared/ui/icons.tsx'
import { FullscreenIcon, MutedIcon, VolumeIcon } from '../../icons.tsx'
import type { Playback } from './use-playback.ts'

const SPEEDS = [1, 1.25, 1.5, 2]

const buttonStyle =
  'flex h-9 min-w-9 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-ink/10 focus-visible:outline-2 focus-visible:outline-cobalt'

interface PlayerControlsProps {
  playback: Playback
  videoRef: RefObject<HTMLVideoElement | null>
  isHidden: boolean
  onToggle: () => void
  onFullscreen: () => void
}

/** The white bar at the bottom of the video. */
export function PlayerControls({ playback, videoRef, isHidden, onToggle, onFullscreen }: PlayerControlsProps) {
  const { isPlaying, time, duration, isMuted, speed } = playback
  const progress = duration > 0 ? (time / duration) * 100 : 0

  const progressStyle: CSSProperties & { '--progress': string } = { '--progress': `${progress}%` }

  function seek(seconds: number) {
    if (videoRef.current) videoRef.current.currentTime = seconds
  }

  function nextSpeed() {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1
    if (videoRef.current) videoRef.current.playbackRate = next
  }

  function toggleSound() {
    const video = videoRef.current
    if (!video) return
    video.muted = !isMuted
    if (isMuted && video.volume === 0) video.volume = 1
  }

  return (
    <div
      className={`text-ink absolute inset-x-2 bottom-2 flex items-center gap-1 rounded-full bg-white/90 py-1 pr-2 pl-2 text-sm leading-none tabular-nums transition-opacity md:inset-x-3.5 md:bottom-3.5 md:gap-2 ${isHidden ? 'pointer-events-none opacity-0' : ''}`}
    >
      <button type="button" aria-label={isPlaying ? 'Pause' : 'Play'} onClick={onToggle} className={buttonStyle}>
        {isPlaying ? <PauseIcon width={15} height={15} /> : <PlayIcon width={15} height={15} />}
      </button>
      <span className="min-w-8 text-right">{formatDuration(time)}</span>
      <input
        type="range"
        aria-label="Position in the video"
        aria-valuetext={`${formatDuration(time)} of ${formatDuration(duration)}`}
        min={0}
        max={duration || 1}
        step={0.1}
        value={Math.min(time, duration || 1)}
        onChange={(event) => seek(Number(event.target.value))}
        style={progressStyle}
        className="player-range mx-1 h-9 min-w-0 flex-1 cursor-pointer"
      />
      <span className="min-w-8">{formatDuration(duration)}</span>
      <button type="button" aria-label={`Speed, now ${speed}×`} onClick={nextSpeed} className={`${buttonStyle} px-1.5`}>
        {speed}×
      </button>
      <button
        type="button"
        aria-label={isMuted ? 'Sound on' : 'Sound off'}
        onClick={toggleSound}
        className={buttonStyle}
      >
        {isMuted ? <MutedIcon /> : <VolumeIcon />}
      </button>
      <button type="button" aria-label="Full screen" onClick={onFullscreen} className={buttonStyle}>
        <FullscreenIcon />
      </button>
    </div>
  )
}
