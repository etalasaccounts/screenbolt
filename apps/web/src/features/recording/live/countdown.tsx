import { useEffect, useRef, useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'

/** Gives the person three seconds to get ready. */
export function Countdown({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [count, setCount] = useState(3)
  const isDone = useRef(false)

  function finish() {
    // The button and the last second can come together, and that must not start two recordings.
    if (isDone.current) return
    isDone.current = true
    onDone()
  }
  const finishRef = useRef(finish)
  finishRef.current = finish

  useEffect(() => {
    const timer = setTimeout(() => (count > 1 ? setCount(count - 1) : finishRef.current()), 1000)
    return () => clearTimeout(timer)
  }, [count])

  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-[34px] bg-[rgb(236_243_248/.72)] backdrop-blur-[10px]">
      <div
        role="timer"
        aria-label={`Recording starts in ${count}`}
        className="bg-cobalt flex size-[220px] items-center justify-center rounded-full text-white shadow-[0_0_0_22px_rgb(255_255_255/.55)] md:size-[300px]"
      >
        <span key={count} className="animate-countdown-pop serif-title text-[140px] leading-none md:text-[190px]">
          {count}
        </span>
      </div>
      <div className="flex gap-2">
        <Button tone="white" size="lg" onClick={onCancel}>
          Cancel
        </Button>
        <Button tone="ink" size="lg" autoFocus onClick={finish}>
          Start now
        </Button>
      </div>
    </div>
  )
}
