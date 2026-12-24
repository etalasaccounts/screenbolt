import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "#/features/legal/legal-page";
import { termsSections } from "#/features/legal/terms-content";
import { pageHead } from "#/shared/config/page-head";

export const Route = createFileRoute("/terms")({
  head: () =>
    pageHead({
      title: "Terms of Service — Screenbolt",
      description:
        "Review the terms and conditions for using Screenbolt's screen recording and video sharing service. Understand your rights and responsibilities.",
      path: "/terms",
    }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      lastUpdated="January 15, 2025"
      sections={termsSections}
      related={{ href: "/privacy", label: "View Privacy Policy" }}
    />
  );
}
