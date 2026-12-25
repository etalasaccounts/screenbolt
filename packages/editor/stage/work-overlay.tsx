/** Lies over the video while something is being made. Without a percentage it only turns. */
export function WorkOverlay({ label, percent }: { label: string; percent: number }) {
  const shown = Math.min(100, Math.round(percent))

  return (
    <div className="ed-work">
      <span className="ed-work-circle">{shown > 0 ? `${shown}%` : <span className="ed-spinner" />}</span>
      {shown > 0 && (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuenow={shown}
          aria-valuemin={0}
          aria-valuemax={100}
          className="ed-work-bar"
        >
          <span style={{ width: `${shown}%` }} />
        </div>
      )}
    </div>
  )
}
