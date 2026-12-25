interface SwitchProps {
  label: string
  isOn: boolean
  onChange: (isOn: boolean) => void
}

/** Turns something on or off right away, without a button to save. */
export function Switch({ label, isOn, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      onClick={() => onChange(!isOn)}
      className={`focus-visible:outline-cobalt relative h-7 w-12 flex-none cursor-pointer rounded-full transition-colors after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 ${isOn ? 'bg-cobalt' : 'bg-[#8b9298]'}`}
    >
      <span
        className={`absolute top-1 left-1 size-5 rounded-full bg-white transition-transform ${isOn ? 'translate-x-5' : ''}`}
      />
    </button>
  )
}
