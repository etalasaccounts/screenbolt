import { createFileRoute } from "@tanstack/react-router";

import { currentUserQuery } from "#/features/accounts/use-current-user";
import { cloudConnectionsQuery } from "#/features/cloud-storage/use-cloud-connections";
import { deviceTokensQuery } from "#/features/devices/use-device-tokens";
import { workspacesQuery } from "#/features/workspaces/use-workspaces";
import { preloadQueries } from "#/shared/http/query-config";
import { SettingsContainer } from "./-components/settings-container";

export const Route = createFileRoute("/d/settings/")({
  loader: ({ context: { queryClient } }) => {
    preloadQueries(queryClient, currentUserQuery);
    preloadQueries(queryClient, workspacesQuery);
    preloadQueries(queryClient, deviceTokensQuery);
    preloadQueries(queryClient, cloudConnectionsQuery);
  },
  component: SettingsPage,
});

function SettingsPage() {
  return <SettingsContainer />;
}
