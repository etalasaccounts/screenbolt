import { createFileRoute, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getCurrentUser } from "#/features/accounts/session";
import { ConnectClient } from "#/features/devices/connect-client";
import { DeviceService } from "#/features/devices/device.service";
import { WorkspaceService } from "#/features/workspaces/workspace.service";

const searchSchema = z.object({ code: z.string().optional() });

const getConnectPage = createServerFn()
  .validator(searchSchema)
  .handler(async ({ data: { code } }) => {
    const user = await getCurrentUser();
    if (!user) throw redirect({ to: "/login", search: code ? { callbackUrl: `/connect?code=${code}` } : {} });
    if (!code) return { code, status: undefined, workspaceName: "" };

    const pairing = await DeviceService.getPairing(code);
    const workspace = user.activeWorkspaceId ? await WorkspaceService.getWorkspace(user.activeWorkspaceId) : null;
    return { code, status: pairing?.status, workspaceName: workspace?.name ?? "Personal" };
  });

export const Route = createFileRoute("/_home/connect")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ code: search.code }),
  loader: ({ deps }) => getConnectPage({ data: deps }),
  component: ConnectPage,
});

function ConnectPage() {
  const { code, status, workspaceName } = Route.useLoaderData();

  // No code: just show the connected-devices entry point info.
  if (!code) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-sm flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-normal tracking-tight">Connect a device</h1>
        <p className="mt-2 text-[0.9375rem] text-[#090b0c]/50">
          This page approves extension pairing requests. Open it from the Screenbolt extension.
        </p>
        <a
          href="/account"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-[#090b0c] px-6 text-[0.9375rem] text-white transition-opacity hover:opacity-85"
        >
          View connected devices
        </a>
      </div>
    );
  }

  // Already handled (approved or expired) — surface a neutral message.
  if (!status || status === "expired") {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-sm flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-normal tracking-tight">
          {status === "expired" ? "This request expired" : "Request not found"}
        </h1>
        <p className="mt-2 text-[0.9375rem] text-[#090b0c]/50">
          {status === "expired"
            ? "The pairing code expired (10 minute window). Please try again from the extension."
            : "That pairing code doesn't match any request."}
        </p>
      </div>
    );
  }

  if (status === "approved") {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-sm flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-normal tracking-tight">Already approved</h1>
        <p className="mt-2 text-[0.9375rem] text-[#090b0c]/50">
          This device was already approved. You can close this tab.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-sm flex-col items-center justify-center">
      <ConnectClient code={code} />
      <p className="mt-6 text-[0.8125rem] text-[#090b0c]/40">
        Connecting to workspace: <span className="font-medium text-[#090b0c]/70">{workspaceName}</span>
      </p>
    </div>
  );
}
