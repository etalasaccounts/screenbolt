import { createFileRoute, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getCurrentUser } from "#/features/accounts/session";
import { BillingService } from "#/features/billing/billing.service";
import { BillingSkeleton } from "#/features/billing/billing-skeleton";
import { BillingView } from "#/features/billing/billing-view";
import { getUserPlan } from "#/features/billing/plans";

const getBillingPage = createServerFn().handler(async () => {
  const user = await getCurrentUser();
  if (!user) throw redirect({ to: "/login" });

  const [plan, subscription] = await Promise.all([getUserPlan(user.id), BillingService.getUserSubscription(user.id)]);
  return {
    plan,
    subscription: subscription && {
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
    },
    clientKey: process.env.MIDTRANS_CLIENT_KEY ?? "",
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
  };
});

export const Route = createFileRoute("/d/settings/billing")({
  validateSearch: z.object({ plan: z.string().optional() }),
  loader: () => getBillingPage(),
  pendingComponent: BillingSkeleton,
  component: BillingPage,
});

function BillingPage() {
  const billing = Route.useLoaderData();
  const { plan } = Route.useSearch();
  const autoCheckout = plan === "pro" || plan === "business" ? plan : undefined;

  return <BillingView {...billing} autoCheckout={autoCheckout} />;
}
