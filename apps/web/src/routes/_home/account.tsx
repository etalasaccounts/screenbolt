import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { Icon } from "@iconify/react";
import { ProfileForm } from "#/features/accounts/profile-form";
import { CloudConnections } from "#/features/cloud-storage/cloud-connections";
import { DeviceList } from "#/features/devices/device-list";
import { getUserInitials, formatDate } from "#/shared/format";
import { currentUserQuery, useCurrentUser } from "#/features/accounts/use-current-user";
import { useWorkspaces, workspacesQuery } from "#/features/workspaces/use-workspaces";
import { deviceTokensQuery, useDeviceTokens } from "#/features/devices/use-device-tokens";
import { cloudConnectionsQuery, useCloudConnections } from "#/features/cloud-storage/use-cloud-connections";
import { preloadQueries } from "#/shared/http/query-config";

export const Route = createFileRoute("/_home/account")({
  loader: ({ context: { queryClient } }) => {
    preloadQueries(queryClient, currentUserQuery);
    preloadQueries(queryClient, workspacesQuery);
    preloadQueries(queryClient, deviceTokensQuery);
    preloadQueries(queryClient, cloudConnectionsQuery);
  },
  component: AccountPage,
});

function AccountPage() {
  const router = useRouter();
  const { data: user, isLoading: userLoading, error: userError } = useCurrentUser();
  const { data: workspaces = [], isLoading: workspacesLoading } = useWorkspaces();
  const { data: deviceTokens = [], isLoading: devicesLoading } = useDeviceTokens();
  const { data: cloudConfig, isLoading: cloudLoading } = useCloudConnections();

  useEffect(() => {
    if (userError) {
      router.navigate({ to: "/login" });
    }
  }, [userError, router]);

  if (userLoading || userError) {
    return (
      <div className="flex items-center justify-center py-24">
        <Icon icon="solar:refresh-linear" className="animate-spin text-[#090b0c]/30" style={{ fontSize: "1.5rem" }} />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-9 border-b border-black/[.07] pb-8">
        <div className="mb-3 flex items-center gap-2">
          <span className="h-px w-4 bg-[#090b0c]/40" />
          <p className="text-[0.6875rem] font-normal uppercase tracking-[0.14rem] text-[#090b0c]/45">
            Settings
          </p>
        </div>
        <h1 className="text-[2.25rem] font-normal leading-[0.98] tracking-tight text-[#090b0c] md:text-[2.75rem]">
          Your <span className="font-serif-italic">account</span>
        </h1>
      </div>

      <section className="mb-6 rounded-3xl border border-black/[.08] bg-white p-6 sm:p-7">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#090b0c] text-lg font-medium text-white">
            {getUserInitials(user.name ?? user.email ?? "?")}
          </div>
          <div>
            <h2 className="text-lg font-medium tracking-tight">{user.name ?? "Account"}</h2>
            <p className="text-[0.875rem] text-[#090b0c]/50">
              Member since {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
        <ProfileForm initialName={user.name ?? ""} email={user.email ?? ""} />
      </section>

      {!cloudLoading && cloudConfig && (
        <section className="mb-6">
          <CloudConnections drive={cloudConfig.drive} dropbox={cloudConfig.dropbox} />
        </section>
      )}

      <section className="mb-6 rounded-3xl border border-black/[.08] bg-white p-6 sm:p-7">
        <h2 className="mb-1 text-lg font-medium tracking-tight">Connected devices</h2>
        <p className="mb-3 text-[0.875rem] text-[#090b0c]/50">
          Devices that can upload recordings to your account. Revoke any you don&apos;t recognize.
        </p>
        {devicesLoading ? (
          <Icon icon="solar:refresh-linear" className="animate-spin text-[#090b0c]/30" style={{ fontSize: "1.5rem" }} />
        ) : (
          <DeviceList devices={deviceTokens} />
        )}
      </section>

      <section className="rounded-3xl border border-black/[.08] bg-white p-6 sm:p-7">
        <h2 className="mb-4 text-lg font-medium tracking-tight">Workspaces</h2>
        {workspacesLoading ? (
          <Icon icon="solar:refresh-linear" className="animate-spin text-[#090b0c]/30" style={{ fontSize: "1.5rem" }} />
        ) : (
          <ul className="divide-y divide-black/[.06]">
            {workspaces.map((ws) => (
              <li key={ws.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-black/[.06] text-[0.8125rem] font-medium">
                    {getUserInitials(ws.name)}
                  </span>
                  <div>
                    <p className="text-[0.9375rem] font-medium">{ws.name}</p>
                    <p className="text-[0.8125rem] text-[#090b0c]/45">
                      {ws.videos.length} {ws.videos.length === 1 ? "video" : "videos"}
                    </p>
                  </div>
                </div>
                {ws.id === user.id && (
                  <span className="rounded-full bg-black/[.06] px-2.5 py-1 text-[0.75rem] text-[#090b0c]/60">
                    Active
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
