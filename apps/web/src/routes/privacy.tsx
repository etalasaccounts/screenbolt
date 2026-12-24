import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "#/features/legal/legal-page";
import { privacySections } from "#/features/legal/privacy-content";
import { pageHead } from "#/shared/config/page-head";

export const Route = createFileRoute("/privacy")({
  head: () =>
    pageHead({
      title: "Privacy Policy — Screenbolt",
      description:
        "Learn how Screenbolt collects, uses, and protects your personal data. Read our complete privacy policy to understand how we handle your information.",
      path: "/privacy",
    }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lastUpdated="January 15, 2025"
      sections={privacySections}
      related={{ href: "/terms", label: "View Terms of Service" }}
    />
  );
}
