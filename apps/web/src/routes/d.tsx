import { createFileRoute, Outlet } from "@tanstack/react-router";

import { DashboardShell } from "./d/-components/dashboard-shell";

export const Route = createFileRoute("/d")({ component: DashboardLayout });

function DashboardLayout() {
  return (
    <DashboardShell>
      <Outlet />
    </DashboardShell>
  );
}
