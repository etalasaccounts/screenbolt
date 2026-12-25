import type { ReactNode } from 'react'

interface ShareRowProps {
  icon: ReactNode
  title: string
  text: string
  /** The switch or the button of this row. */
  action?: ReactNode
  children?: ReactNode
}

export function ShareRow({ icon, title, text, action, children }: ShareRowProps) {
  return (
    <div className="bg-fog rounded-[24px] p-4">
      <div className="flex min-h-11 items-center gap-3.5">
        <span className="text-cobalt flex size-11 flex-none items-center justify-center rounded-[14px] bg-white">
          {icon}
        </span>
        <div className="min-w-0 flex-1 leading-[1.35]">
          <p className="text-base">{title}</p>
          <p className="text-ash text-[15px]">{text}</p>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}
