import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { ReactNode } from 'react'

/** The white panel in the middle of a dark page. Goes in an `AlertDialog.Root` from Radix. */
export function DialogPanel({ children }: { children: ReactNode }) {
  return (
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="bg-ink/45 fixed inset-0 z-[100]" />
      <AlertDialog.Content className="text-ink fixed top-1/2 left-1/2 z-[101] w-[min(calc(100vw-32px),380px)] -translate-x-1/2 -translate-y-1/2 rounded-[28px] bg-white px-6 pt-[26px] pb-5 outline-none">
        {children}
      </AlertDialog.Content>
    </AlertDialog.Portal>
  )
}

export function DialogTitle({ children }: { children: ReactNode }) {
  return <AlertDialog.Title className="serif-title text-[34px] [overflow-wrap:anywhere]">{children}</AlertDialog.Title>
}

export function DialogText({ children }: { children: ReactNode }) {
  return (
    <AlertDialog.Description className="text-ash mt-2.5 mb-[22px] text-base leading-[1.45]">
      {children}
    </AlertDialog.Description>
  )
}
