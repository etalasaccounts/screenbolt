import { createFileRoute } from "@tanstack/react-router";

import { currentUserQuery } from "#/features/accounts/use-current-user";
import { workspaceMembersQuery } from "#/features/workspaces/use-workspace-members";
import { workspacesQuery } from "#/features/workspaces/use-workspaces";
import { preloadQueries } from "#/shared/http/query-config";
import { WorkspaceContainer } from "./-components/workspace-container";

export const Route = createFileRoute("/d/workspace")({
  loader: ({ context: { queryClient } }) => {
    preloadQueries(queryClient, currentUserQuery);
    preloadQueries(queryClient, workspacesQuery);
    preloadQueries(queryClient, workspaceMembersQuery);
  },
  component: WorkspacePage,
});

function WorkspacePage() {
  return <WorkspaceContainer />;
}
