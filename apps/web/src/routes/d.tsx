import { createFileRoute, Navigate, Outlet, redirect } from '@tanstack/react-router'

import { AppShell } from './-components/app-shell.tsx'
import { shellQuery, useShell } from './-components/shell-query.ts'

export const Route = createFileRoute('/d')({
  loader: async ({ context }) => {
    const shell = await context.queryClient.ensureQueryData(shellQuery)
    if (!shell) throw redirect({ to: '/login' })
    return shell
  },
  component: DashboardLayout,
})

function DashboardLayout() {
  const shell = useShell(Route.useLoaderData())
  // The session ended while the page was open.
  if (!shell) return <Navigate to="/login" />

  return (
    <AppShell shell={shell}>
      <Outlet />
    </AppShell>
  )
}
