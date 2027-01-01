import type { CSSProperties } from 'react'

/** How long the bar and its number take to get to a new value. */
export const GLIDE_MS = 500

// Ease-out starts at full speed, so the bar keeps moving when the next value comes before it is there.
const glide: CSSProperties = { transitionDuration: `${GLIDE_MS}ms`, transitionTimingFunction: 'ease-out' }

interface ProgressBarProps {
  /** What the percentage is about, for a screen reader. */
  label: string
  /** From 0 to 100. Fractions make a slow bar move more evenly. */
  percent: number
  /** The size, the place and the color behind the bar. */
  className: string
}

export function ProgressBar({ label, percent, className }: ProgressBarProps) {
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.floor(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`block h-2.5 overflow-hidden rounded-full ${className}`}
    >
      <span
        className="bg-cobalt block h-full rounded-full transition-transform motion-reduce:transition-none"
        style={{ ...glide, transform: `translateX(${percent - 100}%)` }}
      />
    </span>
  )
}

/** Counts to a new percentage as fast as the bar moves. A screen reader gets only the new one. */
export function CountingPercent({ percent }: { percent: number }) {
  const whole = Math.floor(percent)
  const count: CSSProperties & { '--percent': number } = { ...glide, '--percent': whole }

  return (
    <span className="tabular-nums">
      <span
        aria-hidden="true"
        className="counting-percent transition-[--percent] motion-reduce:transition-none"
        style={count}
      />
      <span className="sr-only">{whole}%</span>
    </span>
  )
}
