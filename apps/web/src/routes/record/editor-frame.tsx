import { createFileRoute, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";

import { getCurrentUser } from "#/features/accounts/session";
import { EditorFrameClient } from "#/features/recording/editor/editor-frame-client";

const requireWorkspace = createServerFn().handler(async () => {
  const user = await getCurrentUser();
  if (!user) throw redirect({ to: "/login" });
  if (!user.activeWorkspaceId) throw redirect({ to: "/account" });
});

// Deliberately outside the _home layout -- this route is only ever loaded inside
// the iframe rendered by src/features/recording/editor/editing-view.tsx, as a real
// top-level page/document (not embedded in the layout's shared
// chrome), so packages/editor's global stylesheet can own its whole
// document the way editor.html does in apps/extension without leaking onto
// the rest of the site. See src/features/recording/editor/shared-editor.tsx.
export const Route = createFileRoute("/record/editor-frame")({
  loader: () => requireWorkspace(),
  component: EditorFrameClient,
});
