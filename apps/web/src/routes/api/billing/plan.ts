import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "#/features/accounts/session";
import { BillingService } from "#/features/billing/billing.service";
import { ok, fail } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/billing/plan")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const [{ plan, limits }, subscription] = await Promise.all([
            BillingService.getUserPlanWithLimits(user.id),
            BillingService.getUserSubscription(user.id),
          ]);

          return ok({
            plan,
            limits,
            subscription: subscription
              ? { status: subscription.status, currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null }
              : null,
          });
        } catch (error) {
          console.error("GET /api/billing/plan error:", error);
          return fail("Internal server error", "INTERNAL_ERROR", 500);
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
