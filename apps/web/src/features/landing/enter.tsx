import { type ReactNode, useEffect, useRef, useState } from 'react'

/** Ignores the lowest part of the screen, so people see the movement. */
const VISIBLE_AREA = '0px 0px -12% 0px'

type EnterProps = { children: ReactNode; className?: string }

/**
 * Fades its content in, once, when it scrolls into view. landing.css holds the movement.
 * Only content below the screen gets hidden, and only by script. So nothing on the screen flickers
 * on load, and the page is complete when the script does not run.
 */
export function Enter({ children, className = '' }: EnterProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [isWaiting, setIsWaiting] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || element.getBoundingClientRect().top < window.innerHeight) return

    setIsWaiting(true)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setIsWaiting(false)
        observer.disconnect()
      },
      { rootMargin: VISIBLE_AREA },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} data-waiting={isWaiting || undefined} className={`enter ${className}`}>
      {children}
    </div>
  )
}
