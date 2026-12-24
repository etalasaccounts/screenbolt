import { createFileRoute, Outlet } from '@tanstack/react-router'
import { Toaster } from 'sonner'

import { PublicHeader } from '#/features/site-layout/public-header'
import { AppShell, shellQuery, useShell } from './-components/app-shell'

export const Route = createFileRoute('/_home')({
  loader: ({ context }) => context.queryClient.ensureQueryData(shellQuery),
  component: HomeLayout,
})

function HomeLayout() {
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
        <Toaster position="bottom-center" />
      </div>
    )
  }

  return (
    <AppShell shell={shell}>
      <Outlet />
    </AppShell>
  )
}
