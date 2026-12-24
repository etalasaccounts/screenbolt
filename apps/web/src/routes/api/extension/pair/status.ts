import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { DeviceService } from "#/features/devices/device.service";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

const statusSchema = z.object({ code: z.string().uuid() });

export const Route = createFileRoute("/api/extension/pair/status")({
  server: {
    handlers: {
      /**
       * Extension pairing — status poll. Unauthenticated; the extension polls this
       * until it sees `approved`, at which point the token is returned exactly once
       * (and cleared server-side).
       */
      GET: async ({ request }) => {
        try {
          const { searchParams } = new URL(request.url);
          const parsed = statusSchema.safeParse({ code: searchParams.get("code") });
          if (!parsed.success) {
            return Response.json({ error: "code is required" }, { status: 400 });
          }

          const result = await DeviceService.getPairingStatus(parsed.data.code);
          return Response.json({ status: result.status, token: result.token });
        } catch (error) {
          console.error("GET /api/extension/pair/status error:", error);
          const message = error instanceof Error ? error.message : "Failed to get pairing status";
          if (message === "Pairing request not found") {
            return Response.json({ error: message }, { status: 404 });
          }
          return Response.json({ error: "Failed to get pairing status" }, { status: 500 });
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
