import { queryOptions, useQuery } from "@tanstack/react-query";

import { accountQueryConfig } from "#/shared/http/query-config";

interface DeviceToken {
  id: string;
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
  revoked: boolean;
}

async function fetchDeviceTokens(): Promise<DeviceToken[]> {
  const res = await fetch("/api/devices");
  if (!res.ok) throw new Error("Failed to load device tokens");
  const body = await res.json();
  return body.data;
}

export const deviceTokensQuery = queryOptions({
  queryKey: ["devices"],
  queryFn: fetchDeviceTokens,
  ...accountQueryConfig,
});

export function useDeviceTokens() {
  return useQuery(deviceTokensQuery);
}
