import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { NextIcon, PreviousIcon } from './icons.tsx'

const LEAVE_MS = 260
const SWIPE_DISTANCE_PX = 80
const FLICK_DISTANCE_PX = 24
const FLICK_SPEED_PX_PER_MS = 0.5

type Direction = 'left' | 'right'
type Drag = { card: HTMLElement; pointerId: number; startX: number; startMs: number }

export type DeckCard = { id: string; className: string; content: ReactNode }

type CardDeckProps = {
  /** Names the buttons, as in "Next Record card". */
  label: string
  cards: DeckCard[]
  className?: string
  buttonClassName?: string
}

/** Cards in a grid, or in a pile to swipe through on a phone. landing.css holds the pile. */
export function CardDeck({ label, cards, className = '', buttonClassName = 'bg-fog' }: CardDeckProps) {
  const [top, setTop] = useState(0)
  const [leaving, setLeaving] = useState<Direction | null>(null)
  const drag = useRef<Drag | null>(null)
  const count = cards.length

  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => {
      setTop((current) => (current + 1) % count)
      setLeaving(null)
    }, LEAVE_MS)
    return () => clearTimeout(timer)
  }, [leaving, count])

  const startDrag = (event: PointerEvent<HTMLUListElement>) => {
    const card = event.currentTarget.children[top]
    const isPile = window.matchMedia('(width < 48rem)').matches
    if (!isPile || leaving || drag.current || !(card instanceof HTMLElement)) return

    drag.current = { card, pointerId: event.pointerId, startX: event.clientX, startMs: event.timeStamp }
    event.currentTarget.setPointerCapture(event.pointerId)
    card.style.transition = 'none'
  }

  const moveDrag = (event: PointerEvent) => {
    if (drag.current?.pointerId !== event.pointerId) return
    const { card, startX } = drag.current
    const distance = event.clientX - startX
    card.style.transform = `translateX(${distance}px) rotate(calc(var(--tilt) + ${distance / 18}deg))`
  }

  const endDrag = (event: PointerEvent) => {
    if (drag.current?.pointerId !== event.pointerId) return
    const { card, startX, startMs } = drag.current
    drag.current = null

    const distance = event.clientX - startX
    const speed = Math.abs(distance) / Math.max(1, event.timeStamp - startMs)
    const isFlick = Math.abs(distance) > FLICK_DISTANCE_PX && speed > FLICK_SPEED_PX_PER_MS
    // The browser cancels the drag when the finger scrolls the page instead.
    const isSwipe = event.type !== 'pointercancel' && (Math.abs(distance) > SWIPE_DISTANCE_PX || isFlick)

    card.style.transition = ''
    card.style.transform = ''
    if (isSwipe) setLeaving(distance < 0 ? 'left' : 'right')
  }

  const showNext = () => setLeaving('left')
  const showPrevious = () => {
    if (!leaving) setTop((top + count - 1) % count)
  }

  const button = `pressable flex size-[46px] items-center justify-center rounded-full [--press:.93] hover:opacity-85 ${buttonClassName}`

  return (
    <>
      <ul
        className={`card-deck grid-cols-12 gap-3.5 md:grid ${className}`}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {cards.map((card, index) => (
          <li
            key={card.id}
            data-position={(index - top + count) % count}
            data-leaving={index === top && leaving ? leaving : undefined}
            className={`col-span-12 ${card.className}`}
          >
            {card.content}
          </li>
        ))}
      </ul>
      {/** biome-ignore lint/a11y/useSemanticElements: A fieldset would change the layout. */}
      <div
        role="group"
        aria-label={`${label} cards`}
        className="mt-[22px] flex items-center justify-center gap-3 md:hidden"
      >
        <button type="button" aria-label={`Previous ${label} card`} onClick={showPrevious} className={button}>
          <PreviousIcon />
        </button>
        <span aria-live="polite" className="text-ash min-w-13 text-center">
          {top + 1} of {count}
        </span>
        <button type="button" aria-label={`Next ${label} card`} onClick={showNext} className={button}>
          <NextIcon />
        </button>
      </div>
    </>
  )
}
