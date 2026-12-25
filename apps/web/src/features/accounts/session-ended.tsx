import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { ApiClientError } from '#/shared/http/api-fetch.ts'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'

/** Asks for a new login when the server no longer knows the session of an open page. */
export function SessionEnded() {
  const queryClient = useQueryClient()
  const [isOpen, setOpen] = useState(false)

  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'error') return
        const { error } = event.action
        if (error instanceof ApiClientError && error.status === 401) setOpen(true)
      }),
    [queryClient],
  )

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={() => setOpen(false)}
      title={
        <>
          Log in <em>again</em>
        </>
      }
      text="Nothing is lost. This page waits for you."
      keepLabel="Later"
      confirmLabel="Log in"
      tone="ink"
      onConfirm={async () => {
        const { pathname, search } = window.location
        window.location.href = `/login?${new URLSearchParams({ ended: '1', callbackUrl: pathname + search })}`
      }}
    />
  )
}
