import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getCurrentUser } from "#/features/accounts/session";
import { BillingService } from "#/features/billing/billing.service";
import { ok, fail, handleApiError } from "#/shared/http/api-response";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const bodySchema = z.object({
  orderId: z.string().min(1),
});

export const Route = createFileRoute("/api/billing/verify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await getCurrentUser();
          if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

          const body = await request.json();
          const parsed = bodySchema.safeParse(body);
          if (!parsed.success) return fail("orderId is required", "VALIDATION_ERROR", 400);

          const result = await BillingService.verifyAndActivate(parsed.data.orderId);
          return ok(result);
        } catch (error) {
          return handleApiError(error, "POST /api/billing/verify");
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
