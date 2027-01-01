import { type ComponentProps, type ReactNode, type Ref, type ToggleEvent, useId, useRef, useState } from 'react'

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
      onToggle: ({ newState }: ToggleEvent<HTMLDivElement>) => newState === 'closed' && setOpen(false),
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
  'flex h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 text-left text-base transition-colors hover:bg-fog focus-visible:outline-2 focus-visible:outline-cobalt disabled:cursor-default disabled:opacity-50'

export function MenuItem({ isDanger = false, ...props }: ComponentProps<'button'> & { isDanger?: boolean }) {
  return <button type="button" className={`${menuItemStyle} ${isDanger ? 'text-danger' : ''}`} {...props} />
}
