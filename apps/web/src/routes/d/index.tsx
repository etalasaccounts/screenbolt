import { createFileRoute } from "@tanstack/react-router";

import { LibrarySection } from "#/features/videos/library/library-section";

export const Route = createFileRoute("/d/")({ component: DashboardPage });

function DashboardPage() {
  return <LibrarySection />;
}
