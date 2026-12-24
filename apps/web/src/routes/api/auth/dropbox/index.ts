import { createFileRoute } from "@tanstack/react-router";
import { setCookie } from "@tanstack/react-start/server";

import { getCurrentUser } from "#/features/accounts/session";
import { CloudOAuthService } from "#/features/cloud-storage/cloud-oauth.service";
import { generateOAuthState } from "#/features/cloud-storage/oauth-state";
import { redirectTo } from "#/shared/http/redirect";
import { methodNotAllowed } from "#/shared/http/method-not-allowed";

export const Route = createFileRoute("/api/auth/dropbox/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await getCurrentUser();
          if (!user) return redirectTo(new URL("/login", request.url));

          if (!CloudOAuthService.isDropboxConfigured()) {
            return redirectTo(new URL("/account?error=dropbox-not-configured", request.url));
          }

          const state = generateOAuthState();
          const origin = new URL(request.url).origin;
          const redirectUri = `${origin}/api/auth/dropbox/callback`;

          const authUrl = CloudOAuthService.getDropboxAuthUrl(redirectUri, state);

          setCookie("dropbox_oauth_state", state, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 10 * 60,
            path: "/",
          });
          return redirectTo(authUrl);
        } catch (error) {
          console.error("GET /api/auth/dropbox error:", error);
          return redirectTo(new URL("/account?error=dropbox-oauth", new URL(request.url).origin));
        }
      },
      ANY: methodNotAllowed,
    },
  },
});
