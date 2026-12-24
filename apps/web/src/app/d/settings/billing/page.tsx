import { redirect } from "next/navigation";
import { getCurrentUser } from "#/features/accounts/session";
import { getUserPlan } from "#/features/billing/plans";
import { BillingService } from "#/features/billing/billing.service";
import { BillingView } from "#/features/billing/billing-view";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { plan: planParam } = await searchParams;

  const [plan, subscription] = await Promise.all([
    getUserPlan(user.id),
    BillingService.getUserSubscription(user.id),
  ]);

  const clientKey = process.env.MIDTRANS_CLIENT_KEY ?? "";
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const autoCheckout =
    planParam === "pro" || planParam === "business" ? planParam : undefined;

  return (
    <BillingView
      plan={plan}
      subscription={
        subscription
          ? {
              status: subscription.status,
              currentPeriodEnd:
                subscription.currentPeriodEnd?.toISOString() ?? null,
            }
          : null
      }
      clientKey={clientKey}
      isProduction={isProduction}
      autoCheckout={autoCheckout}
    />
  );
}
