import type { ReactNode } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { CheckIcon } from '#/shared/ui/icons.tsx'
import { MenuItem, MenuPanel, useMenu } from '#/shared/ui/menu.tsx'
import { ChevronDownIcon } from '../icons.tsx'

interface FilterMenuProps {
  /** Says what the menu filters, for a screen reader. */
  label: string
  icon: ReactNode
  /** The choice that shows everything. */
  all: string
  options: { id: string; name: string }[]
  value: string | undefined
  onChange: (id: string | undefined) => void
}

export function FilterMenu({ label, icon, all, options, value, onChange }: FilterMenuProps) {
  const { isOpen, setOpen, ref } = useMenu()
  const choices = [{ id: undefined, name: all }, ...options]
  const current = choices.find(({ id }) => id === value)?.name ?? all

  return (
    <div ref={ref} className="relative">
      <Button aria-label={`${label}: ${current}. Change`} aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        <span className="text-cobalt">{icon}</span>
        <span className="max-w-40 truncate leading-normal">{current}</span>
        <ChevronDownIcon width={14} height={14} />
      </Button>
      {isOpen && (
        <MenuPanel className="top-[calc(100%+6px)] left-0 max-h-80 w-[260px] overflow-y-auto md:right-0 md:left-auto">
          {choices.map(({ id, name }) => (
            <MenuItem
              key={id ?? 'all'}
              aria-current={id === value || undefined}
              onClick={() => {
                setOpen(false)
                onChange(id)
              }}
            >
              <span className="min-w-0 flex-1 truncate">{name}</span>
              {id === value && <CheckIcon className="text-cobalt flex-none" />}
            </MenuItem>
          ))}
        </MenuPanel>
      )}
    </div>
  )
}
