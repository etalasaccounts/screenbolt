import type { ReactNode } from 'react'

import { Switch } from '#/shared/ui/switch.tsx'
import { ChevronDownIcon } from '../icons.tsx'
import type { DeviceControl } from './use-device.ts'

interface DeviceRowProps {
  /** "Camera" or "Microphone". */
  name: string
  icon: ReactNode
  device: DeviceControl
  /** The recording needs it, so nobody can turn it off. */
  isNeeded?: boolean
  children?: ReactNode
}

const problems = { blocked: 'Blocked', missing: 'Not found', busy: 'In use' }

/** Turns a camera or a microphone on, and chooses which one. */
export function DeviceRow({ name, icon, device, isNeeded = false, children }: DeviceRowProps) {
  const { status, options, selectedId } = device
  const problem = status === 'blocked' || status === 'missing' || status === 'busy' ? problems[status] : null
  const isOn = status === 'on' || status === 'ask'
  const selected = options.find(({ id }) => id === selectedId)
  const label = selected?.label || (status === 'off' ? `${name} is off` : name)

  return (
    <div className="bg-fog rounded-[20px]">
      <div className="flex items-center gap-1.5 py-1 pr-3 pl-1">
        <span
          className={`has-[select]:hover:bg-mist relative flex h-[52px] min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 text-base transition-colors has-focus-visible:outline-2 ${isOn ? '' : 'text-ash'}`}
        >
          <span className={`flex-none ${isOn ? 'text-cobalt' : ''}`}>{icon}</span>
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {status === 'on' && options.length > 1 && (
            <>
              <ChevronDownIcon width={15} height={15} />
              <select
                aria-label={`${name} to use`}
                value={selectedId ?? ''}
                onChange={(event) => void device.select(event.target.value)}
                className="absolute inset-0 cursor-pointer opacity-0"
              >
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </>
          )}
        </span>
        {problem && <span className="text-danger pr-2 text-[15px]">{problem}</span>}
        {!problem && !isNeeded && (
          <Switch label={name} isOn={isOn} onChange={(next) => (next ? void device.turnOn() : device.turnOff())} />
        )}
      </div>
      {children}
    </div>
  )
}
