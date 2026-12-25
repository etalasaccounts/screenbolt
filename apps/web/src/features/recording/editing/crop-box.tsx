import { type KeyboardEvent, type PointerEvent, useRef } from 'react'

import { dragBox, type Handle } from './drag-box.ts'
import type { Box } from './edit.ts'

const corners = [
  { handle: 'top-left', label: 'Move the top left corner', className: '-top-3.5 -left-3.5 cursor-nwse-resize' },
  { handle: 'top-right', label: 'Move the top right corner', className: '-top-3.5 -right-3.5 cursor-nesw-resize' },
  {
    handle: 'bottom-left',
    label: 'Move the bottom left corner',
    className: '-bottom-3.5 -left-3.5 cursor-nesw-resize',
  },
  {
    handle: 'bottom-right',
    label: 'Move the bottom right corner',
    className: '-right-3.5 -bottom-3.5 cursor-nwse-resize',
  },
] as const

/** Pixels of the recording for one press of an arrow key. */
const KEY_STEP = 16

interface CropBoxProps {
  picture: { width: number; height: number }
  box: Box
  onChange: (box: Box) => void
}

/** Lies over the video. The person drags the corners, or the box as a whole. The arrow keys do the same. */
export function CropBox({ picture, box, onChange }: CropBoxProps) {
  const area = useRef<HTMLDivElement>(null)
  const drag = useRef<{ handle: Handle; x: number; y: number; box: Box } | null>(null)

  const begin = (handle: Handle) => (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { handle, x: event.clientX, y: event.clientY, box }
  }
  const follow = (event: PointerEvent) => {
    const width = area.current?.clientWidth
    if (!drag.current || !width) return
    const scale = picture.width / width
    const moved = { x: (event.clientX - drag.current.x) * scale, y: (event.clientY - drag.current.y) * scale }
    onChange(dragBox(drag.current.box, drag.current.handle, moved, picture))
  }
  const end = () => {
    drag.current = null
  }
  const nudge = (handle: Handle) => (event: KeyboardEvent) => {
    const moved = {
      ArrowLeft: { x: -KEY_STEP, y: 0 },
      ArrowRight: { x: KEY_STEP, y: 0 },
      ArrowUp: { x: 0, y: -KEY_STEP },
      ArrowDown: { x: 0, y: KEY_STEP },
    }[event.key]
    if (!moved) return
    event.preventDefault()
    onChange(dragBox(box, handle, moved, picture))
  }
  const events = (handle: Handle) => ({
    onPointerDown: begin(handle),
    onPointerMove: follow,
    onPointerUp: end,
    onPointerCancel: end,
    onKeyDown: nudge(handle),
  })
  const percent = (value: number, whole: number) => `${(value / whole) * 100}%`

  const place = {
    left: percent(box.x, picture.width),
    top: percent(box.y, picture.height),
    width: percent(box.width, picture.width),
    height: percent(box.height, picture.height),
  }

  return (
    <div ref={area} className="absolute inset-0 touch-none">
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
        <div className="absolute shadow-[0_0_0_9999px_rgba(4,24,42,.45)]" style={place} />
      </div>
      <div className="absolute rounded-md shadow-[0_0_0_3px_#fff]" style={place}>
        <button
          type="button"
          aria-label="Move the whole area"
          className="focus-visible:outline-cobalt absolute inset-0 cursor-move focus-visible:outline-2"
          {...events('move')}
        />
        {corners.map(({ handle, label, className }) => (
          <button
            key={handle}
            type="button"
            aria-label={label}
            className={`focus-visible:outline-cobalt absolute flex size-7 items-center justify-center rounded-full focus-visible:outline-2 ${className}`}
            {...events(handle)}
          >
            <span className="border-cobalt size-4 rounded-full border-[3px] bg-white" />
          </button>
        ))}
      </div>
    </div>
  )
}
