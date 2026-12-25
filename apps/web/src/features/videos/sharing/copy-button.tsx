import { type ReactNode, useEffect, useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { CheckIcon } from '#/shared/ui/icons.tsx'

type ButtonProps = Pick<Parameters<typeof Button>[0], 'tone' | 'size' | 'className'>

interface CopyButtonProps extends ButtonProps {
  getText: () => string
  onCopied?: () => void
  /** Some browsers and company settings do not let a page copy. */
  onBlocked: () => void
  children: ReactNode
}

/** Says "Copied" on the button itself, because a message elsewhere would stand behind an open dialog. */
export function CopyButton({
  getText,
  onCopied,
  onBlocked,
  tone,
  className = '',
  children,
  ...props
}: CopyButtonProps) {
  const [isCopied, setCopied] = useState(false)

  useEffect(() => {
    if (!isCopied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [isCopied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(getText())
      setCopied(true)
      onCopied?.()
    } catch {
      onBlocked()
    }
  }

  return (
    <Button
      {...props}
      {...(tone && { tone })}
      onClick={copy}
      className={`${className} ${isCopied ? 'bg-leaf! text-ink!' : ''}`}
    >
      {isCopied ? (
        <>
          <CheckIcon width={17} height={17} />
          <span role="status">Copied</span>
        </>
      ) : (
        children
      )}
    </Button>
  )
}
