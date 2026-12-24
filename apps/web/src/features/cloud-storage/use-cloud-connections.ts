import { queryOptions, useQuery } from "@tanstack/react-query";

import { accountQueryConfig } from "#/shared/http/query-config";

interface CloudConfig {
  drive: { configured: boolean; connected: boolean };
  dropbox: { configured: boolean; connected: boolean };
}

async function fetchCloudConnections(): Promise<CloudConfig> {
  const res = await fetch("/api/cloud-config");
  if (!res.ok) throw new Error("Failed to load cloud config");
  const body = await res.json();
  return body.data;
}

export const cloudConnectionsQuery = queryOptions({
  queryKey: ["cloud-config"],
  queryFn: fetchCloudConnections,
  ...accountQueryConfig,
});

export function useCloudConnections() {
  return useQuery(cloudConnectionsQuery);
}
