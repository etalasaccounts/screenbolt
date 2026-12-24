import { queryOptions, useQuery } from "@tanstack/react-query";

import { accountQueryConfig } from "#/shared/http/query-config";

interface Workspace {
  id: string;
  name: string;
  videos: { id: string }[];
  memberCount?: number;
}

async function fetchWorkspaces(): Promise<Workspace[]> {
  const res = await fetch("/api/workspaces");
  if (!res.ok) throw new Error("Failed to load workspaces");
  const body = await res.json();
  return body.data.workspaces;
}

export const workspacesQuery = queryOptions({
  queryKey: ["workspaces"],
  queryFn: fetchWorkspaces,
  ...accountQueryConfig,
});

export function useWorkspaces() {
  return useQuery(workspacesQuery);
}
