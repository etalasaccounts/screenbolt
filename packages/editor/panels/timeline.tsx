import { type KeyboardEvent, type PointerEvent, useRef } from 'react'

import { formatTime } from '../logic/format-time'
import { moveHandle } from '../logic/selection'
import { type Player, usePlayTime } from '../stage/use-player'
import { useEditorState } from '../state/editor-state'
import { BAR_COUNT, useLoudness } from './use-loudness'
import { PICTURE_SLOTS, usePictures } from './use-pictures'

type Handle = 'start' | 'end'

export function Timeline({ player }: { player: Player }) {
  const [{ blob, duration, start, end }, setState] = useEditorState()
  const pictures = usePictures(player.url, duration)
  const bars = useLoudness(blob)
  const strip = useRef<HTMLDivElement>(null)

  function moveTo(handle: Handle, position: number) {
    const next = moveHandle(handle, position, { start, end, duration })
    setState({ [handle]: next })
    player.seek(next * duration)
  }

  function positionOf(event: PointerEvent): number {
    const box = strip.current?.getBoundingClientRect()
    return box ? Math.max(0, Math.min((event.clientX - box.left) / box.width, 1)) : 0
  }

  const handleProps = (handle: Handle) => ({
    role: 'slider',
    tabIndex: 0,
    'aria-label': handle === 'start' ? 'Start' : 'End',
    'aria-valuemin': 0,
    'aria-valuemax': Math.round(duration),
    'aria-valuenow': Math.round((handle === 'start' ? start : end) * duration),
    'aria-valuetext': formatTime((handle === 'start' ? start : end) * duration),
    className: `ed-handle ed-handle--${handle}`,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.stopPropagation()
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) moveTo(handle, positionOf(event))
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const direction = event.key === 'ArrowLeft' ? -1 : 1
      if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || !(duration > 0)) return
      event.preventDefault()
      event.stopPropagation()
      moveTo(handle, (handle === 'start' ? start : end) + (direction * (event.shiftKey ? 5 : 0.5)) / duration)
    },
  })

  return (
    <>
      <div ref={strip} className="ed-strip" onPointerDown={(event) => player.seek(positionOf(event) * duration)}>
        <div className="ed-pictures">
          {PICTURE_SLOTS.map((slot) => (
            <span key={slot} style={pictures[slot] ? { backgroundImage: `url(${pictures[slot]})` } : undefined} />
          ))}
        </div>
        <div className="ed-outside" style={{ left: 0, width: `${start * 100}%` }} />
        <div className="ed-outside" style={{ right: 0, width: `${(1 - end) * 100}%` }} />
        <div className="ed-selection" style={{ left: `${start * 100}%`, right: `${(1 - end) * 100}%` }}>
          <span {...handleProps('start')} />
          <span {...handleProps('end')} />
        </div>
        <Playhead player={player} duration={duration} />
      </div>
      <div aria-hidden="true" className="ed-bars">
        {bars.map((loudness, bar) => {
          const middle = (bar + 0.5) / BAR_COUNT
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: A bar is its place.
              key={bar}
              className={middle >= start && middle <= end ? 'ed-bar--inside' : undefined}
              style={{ height: `${12 + loudness * 80}%` }}
            />
          )
        })}
      </div>
    </>
  )
}

function Playhead({ player, duration }: { player: Player; duration: number }) {
  const time = usePlayTime(player)
  return <span className="ed-playhead" style={{ left: `${duration > 0 ? (time / duration) * 100 : 0}%` }} />
}
