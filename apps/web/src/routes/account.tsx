import { createFileRoute, redirect } from '@tanstack/react-router'

/** The account moved to /d/settings. Old bookmarks still point here. */
export const Route = createFileRoute('/account')({
  beforeLoad: () => {
    throw redirect({ to: '/d/settings', statusCode: 301 })
  },
})
