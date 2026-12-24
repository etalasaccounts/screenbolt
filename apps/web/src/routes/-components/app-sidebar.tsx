import type { ComponentProps } from "react";

import { signOut } from "#/features/accounts/auth-client";
import { useRecording } from "#/features/recording/recording-provider";
import { Sidebar } from "#/features/site-layout/sidebar";

/** Connects the sidebar to the recorder and to logout. */
export function AppSidebar(props: Omit<ComponentProps<typeof Sidebar>, "onRecord" | "onSignOut">) {
  const { openPanel } = useRecording();
  return <Sidebar {...props} onRecord={openPanel} onSignOut={signOut} />;
}
