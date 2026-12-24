import { queryOptions, useQuery } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import type { ReactNode } from "react";
import { Toaster } from "sonner";

import { getCurrentUser } from "#/features/accounts/session";
import { getUserPlan } from "#/features/billing/plans";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { accountQueryConfig } from "#/shared/http/query-config";
import { AppSidebar } from "./app-sidebar";

/** The account and workspaces for the sidebar, or null for a visitor without a session. */
const getShell = createServerFn().handler(async () => {
  const user = await getCurrentUser();
  if (!user) return null;

  const [workspaces, plan] = await Promise.all([WorkspaceService.getWorkspacesForUser(user.id), getUserPlan(user.id)]);
  const active = workspaces.find((workspace) => workspace.id === user.activeWorkspaceId) ?? workspaces[0];
  return {
    user: { id: user.id, name: user.name, email: user.email, image: user.image ?? user.avatarUrl },
    workspaces: workspaces.map(({ id, name }) => ({ id, name })),
    activeWorkspaceId: user.activeWorkspaceId,
    activeWorkspaceMemberCount: active?.memberCount ?? 1,
    plan,
  };
});

/** Every layout with a sidebar shares this query, so moving between them does not load it again. */
export const shellQuery = queryOptions({
  queryKey: ["shell"],
  queryFn: () => getShell(),
  ...accountQueryConfig,
});

type Shell = NonNullable<Awaited<ReturnType<typeof getShell>>>;

/** `loaded` is what the route loader returned. After a change, the query has the newer answer. */
export function useShell(loaded: Shell | null): Shell | null {
  const { data = loaded } = useQuery({ ...shellQuery, initialData: loaded });
  return data;
}

export function AppShell({ shell, children }: { shell: Shell; children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#f5f5f2] text-[#090b0c] md:flex-row flex-col">
      <AppSidebar {...shell} />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 md:px-8">{children}</main>
      <Toaster position="bottom-center" />
    </div>
  );
}
