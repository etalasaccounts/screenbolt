import { BellIcon, DoubleCheckIcon, HistoryIcon } from '../icons.tsx'
import type { CommentStatus } from '../use-comments.ts'

const choices = [
  { value: 'new', label: 'New', icon: BellIcon },
  { value: 'doing', label: 'Doing', icon: HistoryIcon },
  { value: 'done', label: 'Done', icon: DoubleCheckIcon },
] as const

export function StatusControl({ value, onChange }: { value: CommentStatus; onChange: (value: CommentStatus) => void }) {
  return (
    <fieldset className="flex gap-1 rounded-full bg-white p-1">
      <legend className="sr-only">Status</legend>
      {choices.map((choice) => {
        const isActive = choice.value === value
        return (
          <button
            key={choice.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => !isActive && onChange(choice.value)}
            className={`focus-visible:outline-cobalt flex h-11 flex-1 cursor-pointer items-center justify-center gap-[9px] rounded-full px-2 text-base transition-colors focus-visible:outline-2 ${isActive ? 'bg-sky' : 'text-ash hover:bg-fog'}`}
          >
            <choice.icon width={19} height={19} className={isActive ? 'text-cobalt' : ''} />
            {choice.label}
          </button>
        )
      })}
    </fieldset>
  )
}
