import { type KeyboardEvent, type PointerEvent, useRef } from 'react'

import { type Area, type Corner, moveArea, moveCorner } from '../logic/crop-area'

const CORNERS: Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
const KEY_STEP = 16
const ARROWS: Record<string, [right: number, down: number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
}

interface CropOverlayProps {
  area: Area
  video: { width: number; height: number }
  onChange: (area: Area) => void
}

export function CropOverlay({ area, video, onChange }: CropOverlayProps) {
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; area: Area } | null>(null)

  const move = (from: Area, corner: Corner | null, right: number, down: number) =>
    onChange(corner ? moveCorner(from, corner, right, down, video) : moveArea(from, right, down, video))

  const handlers = (corner: Corner | null) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.stopPropagation()
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { x: event.clientX, y: event.clientY, area }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = drag.current
      const shownWidth = root.current?.clientWidth
      if (!from || !shownWidth) return
      event.stopPropagation()
      const scale = video.width / shownWidth
      move(from.area, corner, (event.clientX - from.x) * scale, (event.clientY - from.y) * scale)
    },
    onLostPointerCapture: () => {
      drag.current = null
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const step = ARROWS[event.key]
      if (!step) return
      event.preventDefault()
      event.stopPropagation()
      move(area, corner, ...step)
    },
  })

  const percent = (value: number, whole: number) => `${(value / whole) * 100}%`

  return (
    <div ref={root} className="ed-crop">
      <div
        className="ed-crop-area"
        style={{
          left: percent(area.left, video.width),
          top: percent(area.top, video.height),
          width: percent(area.width, video.width),
          height: percent(area.height, video.height),
        }}
        {...handlers(null)}
      >
        {CORNERS.map((corner) => (
          <button
            key={corner}
            type="button"
            aria-label={`Move the ${corner.replace('-', ' ')} corner`}
            className={`ed-crop-corner ed-crop-corner--${corner}`}
            {...handlers(corner)}
          />
        ))}
      </div>
    </div>
  )
}
