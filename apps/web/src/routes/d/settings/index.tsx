import { createFileRoute } from "@tanstack/react-router";

import { SettingsContainer } from "./-components/settings-container";

export const Route = createFileRoute("/d/settings/")({ component: SettingsPage });

function SettingsPage() {
  return <SettingsContainer />;
}
