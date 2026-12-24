import { createFileRoute } from "@tanstack/react-router";

import { LibrarySection } from "#/features/videos/library/library-section";
import { videosQuery } from "#/features/videos/library/use-videos";
import { preloadQueries } from "#/shared/http/query-config";

export const Route = createFileRoute("/d/")({
  loader: ({ context }) => preloadQueries(context.queryClient, videosQuery),
  component: DashboardPage,
});

function DashboardPage() {
  return <LibrarySection />;
}
