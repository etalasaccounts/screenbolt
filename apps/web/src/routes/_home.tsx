import { createFileRoute, Outlet } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { Toaster } from "sonner";

import { getCurrentUser } from "#/features/accounts/session";
import { PublicHeader } from "#/features/site-layout/public-header";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { QueryProvider } from "#/shared/ui/query-provider";
import { AppSidebar } from "./-components/app-sidebar";

/** The account and workspaces for the sidebar, or null for a visitor without a session. */
const getShell = createServerFn().handler(async () => {
  const user = await getCurrentUser();
  if (!user) return null;

  const workspaces = await WorkspaceService.getWorkspacesForUser(user.id);
  const active = workspaces.find((workspace) => workspace.id === user.activeWorkspaceId) ?? workspaces[0];
  return {
    user: { id: user.id, name: user.name, email: user.email, image: user.image ?? user.avatarUrl },
    workspaces: workspaces.map(({ id, name }) => ({ id, name })),
    activeWorkspaceId: user.activeWorkspaceId,
    activeWorkspaceMemberCount: active?.memberCount ?? 1,
  };
});

export const Route = createFileRoute("/_home")({
  loader: () => getShell(),
  component: HomeLayout,
});

function HomeLayout() {
  const shell = Route.useLoaderData();

  // Only /watch/$id is open to visitors without a session (see public-paths.ts), so
  // they came from a share link. They get a slim header instead of the sidebar,
  // whose navigation is hidden for them: an empty 240px column is a poor first
  // impression, and this is the moment they are most likely to sign up.
  if (!shell) {
    return (
      <QueryProvider>
        <div className="flex min-h-screen flex-col bg-[#f5f5f2] text-[#090b0c]">
          <PublicHeader />
          <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 md:px-8"><Outlet /></main>
          <Toaster position="bottom-center" />
        </div>
      </QueryProvider>
    );
  }

  return (
    <QueryProvider>
      <div className="flex min-h-screen bg-[#f5f5f2] text-[#090b0c] md:flex-row flex-col">
        <AppSidebar
          user={shell.user}
          workspaces={shell.workspaces}
          activeWorkspaceId={shell.activeWorkspaceId}
          activeWorkspaceMemberCount={shell.activeWorkspaceMemberCount}
        />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 md:px-8"><Outlet /></main>
        <Toaster position="bottom-center" />
      </div>
    </QueryProvider>
  );
}
