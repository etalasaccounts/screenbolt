import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'

import { formatDuration } from '#/shared/format.ts'
import { type Box, isInside, lengthOf, type Range, SHORTEST_SECONDS, toRecordingTime } from './edit.ts'
import type { OpenRecording } from './open-recording.ts'
import { PEAKS_PER_SECOND, readPeaks, readPictures } from './timeline-pictures.ts'

const PICTURES = Array.from({ length: 9 }, (_, index) => index)
const BARS = Array.from({ length: 96 }, (_, index) => index)

interface TimelineProps {
  recording: OpenRecording
  parts: readonly Range[]
  mutes: readonly Range[]
  crop: Box | null
  /** In seconds of the result, like `selection`. */
  seconds: number
  onSeek: (seconds: number) => void
  selection: Range
  onSelect: (selection: Range) => void
}

/** The whole result from left to right, with the piece that the buttons work on between two handles. */
export function Timeline({ recording, parts, mutes, crop, seconds, onSeek, selection, onSelect }: TimelineProps) {
  const total = lengthOf(parts)
  const percent = (value: number) => `${(value / total) * 100}%`

  return (
    <>
      <div className="relative h-[84px]">
        <Pictures recording={recording} parts={parts} crop={crop} />
        <input
          type="range"
          data-position
          aria-label="Position in the video"
          aria-valuetext={formatDuration(seconds)}
          min={0}
          max={total}
          step={0.01}
          value={seconds}
          onChange={(event) => onSeek(event.target.valueAsNumber)}
          className="peer absolute inset-0 size-full cursor-pointer opacity-0"
        />
        <Shade style={{ left: 0, width: percent(selection.start) }} className="rounded-l-2xl" />
        <Shade style={{ right: 0, width: percent(total - selection.end) }} className="rounded-r-2xl" />
        <div
          className="border-cobalt pointer-events-none absolute -inset-y-1 rounded-2xl border-y-4"
          style={{ left: percent(selection.start), right: percent(total - selection.end) }}
        />
        <Handle
          side="start"
          value={selection.start}
          total={total}
          onMove={(value) =>
            onSelect({ ...selection, start: Math.max(0, Math.min(value, selection.end - SHORTEST_SECONDS)) })
          }
        />
        <Handle
          side="end"
          value={selection.end}
          total={total}
          onMove={(value) =>
            onSelect({ ...selection, end: Math.min(total, Math.max(value, selection.start + SHORTEST_SECONDS)) })
          }
        />
        <span
          aria-hidden="true"
          className="bg-leaf pointer-events-none absolute -inset-y-3 -ml-0.5 w-1 rounded shadow-[0_0_0_2px_#fff] peer-focus-visible:shadow-[0_0_0_4px_var(--color-cobalt)]"
          style={{ left: percent(seconds) }}
        />
      </div>
      {recording.audio && (
        <Loudness
          audio={recording.audio}
          seconds={recording.seconds}
          parts={parts}
          mutes={mutes}
          selection={selection}
        />
      )}
    </>
  )
}

function Shade({ style, className }: { style: CSSProperties; className: string }) {
  return <div className={`pointer-events-none absolute inset-y-0 bg-white/70 ${className}`} style={style} />
}

interface HandleProps {
  side: 'start' | 'end'
  value: number
  total: number
  onMove: (value: number) => void
}

function Handle({ side, value, total, onMove }: HandleProps) {
  const grabbedAt = useRef<number | null>(null)
  const limit = (next: number) => Math.min(Math.max(next, 0), total)

  function follow(event: PointerEvent<HTMLElement>) {
    const track = event.currentTarget.parentElement
    if (grabbedAt.current === null || !track) return
    const { left, width } = track.getBoundingClientRect()
    onMove(limit(((event.clientX - grabbedAt.current - left) / width) * total))
  }

  function nudge(event: KeyboardEvent) {
    const step = event.shiftKey ? 5 : 0.5
    const next = {
      ArrowLeft: value - step,
      ArrowDown: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      Home: 0,
      End: total,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onMove(limit(next))
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={side === 'start' ? 'Start' : 'End'}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={value}
      aria-valuetext={formatDuration(value)}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        const { left, width } = event.currentTarget.getBoundingClientRect()
        // The edge of the selection is at the inner side of the handle.
        grabbedAt.current = event.clientX - (side === 'start' ? left : left + width)
      }}
      onPointerMove={follow}
      onPointerUp={() => {
        grabbedAt.current = null
      }}
      onPointerCancel={() => {
        grabbedAt.current = null
      }}
      onKeyDown={nudge}
      className={`bg-cobalt focus-visible:outline-ink absolute -inset-y-1 flex w-[18px] cursor-ew-resize touch-none items-center justify-center after:absolute after:-inset-x-2 after:inset-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${side === 'start' ? 'rounded-l-2xl' : '-translate-x-full rounded-r-2xl'}`}
      style={{ left: `${(value / total) * 100}%` }}
    >
      <span className="h-6 w-1 rounded bg-white" />
    </div>
  )
}

function Pictures({ recording, parts, crop }: Pick<TimelineProps, 'recording' | 'parts' | 'crop'>) {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([])

  useEffect(() => {
    const total = lengthOf(parts)
    const moments = PICTURES.map((index) => toRecordingTime(parts, ((index + 0.5) / PICTURES.length) * total))
    let isCurrent = true
    async function draw() {
      for await (const { index, canvas } of readPictures(recording, crop, moments)) {
        if (!isCurrent) return
        const target = canvases.current[index]
        if (!target) continue
        target.width = canvas.width
        target.height = canvas.height
        target.getContext('2d')?.drawImage(canvas, 0, 0)
      }
    }
    // Without pictures the timeline still works.
    draw().catch((error: unknown) => {
      if (isCurrent) console.warn('No pictures for the timeline', error)
    })
    return () => {
      isCurrent = false
    }
  }, [recording, parts, crop])

  return (
    <div aria-hidden="true" className="absolute inset-0 flex gap-1 overflow-hidden rounded-2xl">
      {PICTURES.map((index) => (
        <canvas
          key={index}
          ref={(element) => {
            canvases.current[index] = element
          }}
          className="bg-sky h-full min-w-0 flex-1 object-cover"
        />
      ))}
    </div>
  )
}

interface LoudnessProps {
  audio: NonNullable<OpenRecording['audio']>
  seconds: number
  parts: readonly Range[]
  mutes: readonly Range[]
  selection: Range
}

function Loudness({ audio, seconds, parts, mutes, selection }: LoudnessProps) {
  const [peaks, setPeaks] = useState<Float32Array | null>(null)

  useEffect(() => {
    const stop = new AbortController()
    readPeaks(audio, seconds, stop.signal).then(setPeaks, (error: unknown) => {
      if (!stop.signal.aborted) console.warn('No loudness for the timeline', error)
    })
    return () => stop.abort()
  }, [audio, seconds])

  const loudest = useMemo(() => (peaks ? peaks.reduce((most, peak) => Math.max(most, peak), 0) : 0) || 1, [peaks])
  const barSeconds = lengthOf(parts) / BARS.length
  const heights = useMemo(
    () =>
      BARS.map((bar) => {
        const from = toRecordingTime(parts, bar * barSeconds)
        if (!peaks || isInside(mutes, toRecordingTime(parts, (bar + 0.5) * barSeconds))) return 0
        const first = Math.floor(from * PEAKS_PER_SECOND)
        const count = Math.max(1, Math.ceil(barSeconds * PEAKS_PER_SECOND))
        return Math.max(...peaks.subarray(first, first + count), 0) / loudest
      }),
    [peaks, loudest, parts, mutes, barSeconds],
  )

  return (
    <div aria-hidden="true" className="mt-[18px] flex h-9 items-center gap-[3px]">
      {BARS.map((bar) => {
        const middle = (bar + 0.5) * barSeconds
        const isSelected = middle >= selection.start && middle < selection.end
        return (
          <span
            key={bar}
            className={`flex-1 rounded transition-[height] ${isSelected ? 'bg-cobalt' : 'bg-[#cdd5da]'}`}
            style={{ height: `${Math.max(8, (heights[bar] ?? 0) * 100)}%` }}
          />
        )
      })}
    </div>
  )
}
