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
      className={`pressable relative h-7 w-12 flex-none rounded-full [--press:.94] after:absolute after:-inset-2 ${isOn ? 'bg-cobalt hover:bg-cobalt-deep' : 'bg-[#8b9298] hover:bg-[#767d83]'}`}
    >
      <span
        className={`absolute top-1 left-1 size-5 rounded-full bg-white transition-transform duration-200 motion-reduce:transition-none ${isOn ? 'translate-x-5' : ''}`}
      />
    </button>
  )
}
