import { Toaster } from 'sonner'

import { CheckCircleIcon, InfoIcon, WarningIcon } from './icons.tsx'
import { Spinner } from './spinner.tsx'

/** Shows what `toast()` from sonner is given, as the black pill of the design. */
export function AppToaster() {
  return (
    <Toaster
      position="bottom-center"
      icons={{
        success: <CheckCircleIcon width={21} height={21} className="text-leaf" />,
        error: <WarningIcon width={21} height={21} className="text-[#ff8a80]" />,
        info: <InfoIcon width={21} height={21} />,
        loading: <Spinner className="size-5 border-2 border-[#4a5157] border-t-white" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            '[--focus-ring:#fff] inset-x-0 mx-auto flex min-h-14 w-fit max-w-full items-center gap-3 rounded-[28px] bg-ink py-1.5 pr-2 pl-5 font-sans text-base leading-[1.35] text-white shadow-[0_20px_40px_-16px_rgba(4,24,42,.5)]',
          content: 'flex-1 pr-4',
          icon: 'relative flex size-[21px] flex-none items-center justify-center',
          actionButton:
            'pressable [--press:.97] h-11 flex-none rounded-full bg-white px-5 text-[15px] text-ink hover:bg-mist',
        },
      }}
    />
  )
}
