"use client";

import type { ComponentProps } from "react";

import { useRecording } from "#/features/recording/recording-provider";
import { Sidebar } from "#/features/site-layout/sidebar";

/** Connects the sidebar's Record button to the recorder. */
export function AppSidebar(props: Omit<ComponentProps<typeof Sidebar>, "onRecord">) {
  const { openPanel } = useRecording();
  return <Sidebar {...props} onRecord={openPanel} />;
}
