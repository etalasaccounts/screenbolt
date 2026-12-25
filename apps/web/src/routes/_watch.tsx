import { createFileRoute, Outlet } from '@tanstack/react-router'
import { PublicHeader } from '#/features/site-layout/public-header'
import { AppToaster } from '#/shared/ui/app-toaster'
import { AppShell } from './-components/app-shell'
import { shellQuery, useShell } from './-components/shell-query'

export const Route = createFileRoute('/_watch')({
  loader: ({ context }) => context.queryClient.ensureQueryData(shellQuery),
  component: WatchLayout,
})

function WatchLayout() {
  const shell = useShell(Route.useLoaderData())

  // Only /watch/$id is open to visitors without a session (see public-paths.ts), so
  // they came from a share link. They get a slim header instead of the sidebar,
  // whose navigation is hidden for them: an empty 240px column is a poor first
  // impression, and this is the moment they are most likely to sign up.
  if (!shell) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f5f5f2] text-[#090b0c]">
        <PublicHeader />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 md:px-8">
          <Outlet />
        </main>
        <AppToaster />
      </div>
    )
  }

  return (
    <AppShell shell={shell}>
      <Outlet />
    </AppShell>
  )
}
