import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getCurrentUser } from "#/features/accounts/session";
import { WorkspaceService } from "#/features/workspaces/workspace.service";
import { pageHead } from "#/shared/config/page-head";
import { ApiError } from "#/shared/http/errors";

/** Joins the workspace. Returns a message only when that fails. */
const acceptInvite = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string() }))
  .handler(async ({ data: { token } }) => {
    const user = await getCurrentUser();
    if (!user) throw redirect({ to: "/login", search: { callbackUrl: `/invite/${token}` } });

    try {
      await WorkspaceService.acceptInvite(token, user.id);
    } catch (error) {
      return error instanceof ApiError ? error.message : "Something went wrong.";
    }
    throw redirect({ to: "/d" });
  });

export const Route = createFileRoute("/invite/$token")({
  loader: ({ params }) => acceptInvite({ data: params }),
  head: () => pageHead({ title: "Invite", robots: { index: false, follow: false } }),
  component: InvitePage,
});

function InvitePage() {
  const message = Route.useLoaderData();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f5f5f2] px-6 text-center text-[#090b0c]">
      <h1 className="text-[1.5rem] font-normal">Invite link not valid</h1>
      <p className="text-[0.9375rem] text-[#090b0c]/60">{message}</p>
      <Link to="/d" className="text-[0.875rem] text-[#090b0c] underline">
        Go to your workspace
      </Link>
    </div>
  );
}
