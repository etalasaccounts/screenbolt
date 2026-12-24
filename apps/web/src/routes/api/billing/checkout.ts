import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getCurrentUser } from "#/features/accounts/session";
import { BillingService } from "#/features/billing/billing.service";
import { ok, fail, handleApiError } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const bodySchema = z.object({
  plan: z.enum(["pro", "business"]),
});

export const Route = createFileRoute("/api/billing/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const body = await request.json();
          const parsed = bodySchema.safeParse(body);
          if (!parsed.success) return fail("Invalid plan", "VALIDATION_ERROR", 400);

          const { plan } = parsed.data;
          const { snapToken, redirectUrl, orderId } = await BillingService.createCheckoutToken(
            user.id,
            user.email ?? "",
            user.name ?? user.email ?? "User",
            plan,
          );

          return ok({ snapToken, redirectUrl, orderId });
        } catch (error) {
          return handleApiError(error, "POST /api/billing/checkout");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
