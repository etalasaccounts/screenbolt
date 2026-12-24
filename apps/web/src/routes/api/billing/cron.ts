import { createFileRoute } from "@tanstack/react-router";
import { BillingService } from "#/features/billing/billing.service";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/billing/cron")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = request.headers.get("authorization");
        const secret = process.env.CRON_SECRET;

        if (!secret || auth !== `Bearer ${secret}`) {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        try {
          await BillingService.runDailyExpiry();
          return Response.json({ ok: true });
        } catch (error) {
          console.error("GET /api/billing/cron error:", error);
          return Response.json({ error: "Cron failed" }, { status: 500 });
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
