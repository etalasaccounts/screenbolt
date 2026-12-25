import { createFileRoute, redirect } from '@tanstack/react-router'

/** The library moved to /d. Old bookmarks still point here. */
export const Route = createFileRoute('/home')({
  beforeLoad: () => {
    throw redirect({ to: '/d', statusCode: 301 })
  },
})
