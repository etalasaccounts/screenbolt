import { type ComponentProps, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'

interface MenuState {
  isOpen: boolean
  setOpen: (isOpen: boolean) => void
  /** Goes on the element that holds both the button and the panel. */
  ref: RefObject<HTMLDivElement | null>
}

/** A panel under a button. It closes on Escape and on a click outside. */
export function useMenu(): MenuState {
  const [isOpen, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) setOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      ref.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen])

  return { isOpen, setOpen, ref }
}

/** `className` sets where the panel opens. */
export function MenuPanel({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div
      className={`ring-ink/5 absolute z-50 rounded-[28px] bg-white p-2.5 shadow-[0_30px_60px_-20px_rgba(4,30,60,.35)] ring-1 ${className}`}
    >
      {children}
    </div>
  )
}

/** The look of one line in a menu, for a link. Use `MenuItem` for a button. */
export const menuItemStyle =
  'flex h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 text-left text-base transition-colors hover:bg-fog focus-visible:outline-2 focus-visible:outline-cobalt disabled:cursor-default disabled:opacity-50'

export function MenuItem({ isDanger = false, ...props }: ComponentProps<'button'> & { isDanger?: boolean }) {
  return <button type="button" className={`${menuItemStyle} ${isDanger ? 'text-danger' : ''}`} {...props} />
}
