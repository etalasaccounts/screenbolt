import { queryOptions, useQuery } from "@tanstack/react-query";

import { accountQueryConfig } from "#/shared/http/query-config";

type BillingPlanData = {
  plan: string;
  subscription: { status: string; currentPeriodEnd: string | null } | null;
};

async function fetchBillingPlan(): Promise<BillingPlanData> {
  const res = await fetch("/api/billing/plan");
  if (!res.ok) throw new Error("Failed to load billing plan");
  const body = await res.json();
  return { plan: body.data.plan, subscription: body.data.subscription ?? null };
}

export const billingPlanQuery = queryOptions({
  queryKey: ["billing-plan"],
  queryFn: fetchBillingPlan,
  ...accountQueryConfig,
});

export function useBillingPlan() {
  return useQuery(billingPlanQuery);
}
