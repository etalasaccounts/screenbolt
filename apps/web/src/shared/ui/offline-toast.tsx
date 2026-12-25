import { useEffect } from 'react'
import { toast } from 'sonner'

import { OfflineIcon } from './icons.tsx'

/** Stays for as long as the browser has no connection. */
export function OfflineToast() {
  useEffect(() => {
    let id: string | number | undefined
    function show() {
      id = toast('You’re offline. We’ll catch up.', {
        icon: <OfflineIcon width={21} height={21} />,
        duration: Number.POSITIVE_INFINITY,
      })
    }
    function hide() {
      toast.dismiss(id)
    }
    window.addEventListener('offline', show)
    window.addEventListener('online', hide)
    return () => {
      window.removeEventListener('offline', show)
      window.removeEventListener('online', hide)
    }
  }, [])

  return null
}
