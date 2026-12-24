import { createFileRoute } from "@tanstack/react-router";

import { WorkspaceContainer } from "./-components/workspace-container";

export const Route = createFileRoute("/d/workspace")({ component: WorkspacePage });

function WorkspacePage() {
  return <WorkspaceContainer />;
}
