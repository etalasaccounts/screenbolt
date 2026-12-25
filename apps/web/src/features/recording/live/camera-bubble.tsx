import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'

import { type CameraPosition, startPosition } from '../capture/camera-position.ts'
import { LiveVideo } from './live-video.tsx'

const between = (value: number) => Math.min(1, Math.max(0, value))
const STEP = 0.05

interface CameraBubbleProps {
  stream: MediaStream
  onMove: (position: CameraPosition) => void
}

/** Shows the person where the camera stands in the recording. Moving it here moves it there. */
export function CameraBubble({ stream, onMove }: CameraBubbleProps) {
  const areaRef = useRef<HTMLDivElement>(null)
  const grip = useRef<{ x: number; y: number } | null>(null)
  const [position, setPosition] = useState(startPosition)

  function move(next: CameraPosition) {
    const inside = { x: between(next.x), y: between(next.y) }
    setPosition(inside)
    onMove(inside)
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    const box = event.currentTarget.getBoundingClientRect()
    grip.current = { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const area = areaRef.current?.getBoundingClientRect()
    if (!grip.current || !area) return
    const { offsetWidth: size } = event.currentTarget
    move({
      x: (event.clientX - grip.current.x - area.left) / (area.width - size),
      y: (event.clientY - grip.current.y - area.top) / (area.height - size),
    })
  }

  function onKeyDown({ key }: KeyboardEvent) {
    if (key === 'ArrowLeft') move({ ...position, x: position.x - STEP })
    if (key === 'ArrowRight') move({ ...position, x: position.x + STEP })
    if (key === 'ArrowUp') move({ ...position, y: position.y - STEP })
    if (key === 'ArrowDown') move({ ...position, y: position.y + STEP })
  }

  return (
    <div ref={areaRef} className="pointer-events-none fixed inset-9 z-50">
      <button
        type="button"
        aria-label="Your camera. Drag it, or use the arrow keys"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => {
          grip.current = null
        }}
        onKeyDown={onKeyDown}
        style={{
          left: `${position.x * 100}%`,
          top: `${position.y * 100}%`,
          translate: `${-position.x * 100}% ${-position.y * 100}%`,
        }}
        className="bg-sky focus-visible:outline-cobalt pointer-events-auto absolute size-[184px] cursor-grab touch-none overflow-hidden rounded-full shadow-[0_0_0_6px_#fff,0_30px_60px_-16px_rgb(4_24_42/.5)] focus-visible:outline-3 focus-visible:outline-offset-8 active:cursor-grabbing"
      >
        <LiveVideo stream={stream} />
      </button>
    </div>
  )
}
