import { type ComponentProps, type ReactNode, type Ref, type ToggleEvent, useId, useRef, useState } from 'react'

import { waitForExit } from './wait-for-exit.ts'

interface MenuPanelProps {
  id: string
  ref: Ref<HTMLDivElement>
  isOpen: boolean
  onBeforeToggle: (event: ToggleEvent<HTMLDivElement>) => void
  onToggle: (event: ToggleEvent<HTMLDivElement>) => void
  className?: string
  children: ReactNode
}

/**
 * A button that opens a panel. The browser puts the panel above the whole page, so nothing around the button can cut
 * it off. It also closes the panel on Escape and on a click outside, and then gives the focus back to the button.
 */
export function useMenu() {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [isOpen, setOpen] = useState(false)

  async function empty(element: HTMLDivElement) {
    await waitForExit(element)
    // A quick second click can open it again on its way out.
    if (!element.matches(':popover-open')) setOpen(false)
  }

  return {
    /** Goes on the button. */
    button: { popoverTarget: id },
    /** Goes on the `MenuPanel`. */
    panel: {
      id,
      ref,
      isOpen,
      onBeforeToggle: ({ newState }: ToggleEvent<HTMLDivElement>) => newState === 'open' && setOpen(true),
      // Not before it closes. The browser only gives the focus back when it finds it inside the panel.
      onToggle: ({ newState, currentTarget }: ToggleEvent<HTMLDivElement>) => {
        if (newState === 'closed') void empty(currentTarget)
      },
    },
    close: () => ref.current?.hidePopover(),
  }
}

/** `menu-panel` in app.css finds the place for it. `className` sets its width. */
export function MenuPanel({ isOpen, className = '', children, ...popover }: MenuPanelProps) {
  return (
    <div
      popover="auto"
      className={`menu-panel ring-ink/5 text-ink rounded-[28px] bg-white p-2.5 shadow-[0_30px_60px_-20px_rgba(4,30,60,.35)] ring-1 ${className}`}
      {...popover}
    >
      {isOpen && children}
    </div>
  )
}

/** The look of one line in a menu, for a link. Use `MenuItem` for a button. */
export const menuItemStyle =
  'pressable flex h-12 w-full items-center gap-3 rounded-2xl px-3.5 text-left text-base -outline-offset-2 hover:bg-fog disabled:opacity-50'

export function MenuItem({ isDanger = false, ...props }: ComponentProps<'button'> & { isDanger?: boolean }) {
  return <button type="button" className={`${menuItemStyle} ${isDanger ? 'text-danger' : ''}`} {...props} />
}
