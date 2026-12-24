import { redirect } from "next/navigation";

import { getCurrentUser } from "#/features/accounts/session";
import { EditorFrameClient } from "#/features/recording/editor/editor-frame-client";

// Deliberately outside app/(home) -- this route is only ever loaded inside
// the iframe rendered by src/features/recording/editor/editing-view.tsx, as a real
// top-level page/document (not embedded in the (home) route group's shared
// chrome), so packages/editor's global stylesheet can own its whole
// document the way editor.html does in apps/extension without leaking onto
// the rest of the site. See src/features/recording/editor/shared-editor.tsx.
//
// Session-gated, so it can never be prerendered -- unlike the pages under
// app/(home), this route has no layout above it to opt out on its behalf.
export const dynamic = "force-dynamic";

export default async function EditorFramePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.activeWorkspaceId) redirect("/account");

  return <EditorFrameClient />;
}
