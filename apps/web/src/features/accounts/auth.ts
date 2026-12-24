import { Auth, createActionURL, setEnvDefaults, type AuthConfig } from "@auth/core";
import type { Provider } from "@auth/core/providers";
import Credentials from "@auth/core/providers/credentials";
import Google from "@auth/core/providers/google";
import type { Session } from "@auth/core/types";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { getRequest } from "@tanstack/react-start/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { db } from "#/shared/db/client";
import { authSchema } from "#/shared/db/schema";
import { getUserByEmail } from "./users.queries.server";
import { ensureActiveWorkspace } from "#/shared/db/active-workspace.queries.server";
import { upsertSubscription } from "#/shared/db/subscriptions.queries.server";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const providers: Provider[] = [
  Credentials({
    name: "credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = credentialsSchema.safeParse(credentials);
      if (!parsed.success) return null;

      const email = parsed.data.email.toLowerCase();
      const user = await getUserByEmail(email);

      if (!user || !user.password) return null;

      const valid = await bcrypt.compare(parsed.data.password, user.password);
      if (!valid) return null;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
      };
    },
  }),
];

// Google OAuth is optional — only register it when credentials are present so
// the app still boots (credentials login works) without them configured.
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
  );
}

const config: AuthConfig = {
  basePath: "/api/auth",
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  adapter: DrizzleAdapter(db, authSchema),
  trustHost: true,
  providers,
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      return session;
    },
  },
  events: {
    // For OAuth sign-ups the adapter creates the user without a workspace.
    // Provision a "Personal" workspace here so the shell works immediately.
    async createUser({ user }) {
      if (!user.id) return;
      try {
        await ensureActiveWorkspace(user.id);
      } catch (error) {
        console.error("Failed to provision Personal workspace:", error);
      }
      try {
        await upsertSubscription({
          userId: user.id,
          plan: "free",
          status: "active",
          midtransOrderId: null,
          currentPeriodStart: null,
          currentPeriodEnd: null,
        });
      } catch (error) {
        console.error("Failed to provision free subscription:", error);
      }
    },
  },
};
// NEXTAUTH_SECRET and NEXTAUTH_URL are the names that production already uses.
const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
if (secret) config.secret = secret;
setEnvDefaults(process.env, config, true);

/** Behind a proxy the request can carry an internal address. The configured one wins. */
function withPublicOrigin(request: Request): Request {
  const publicUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL;
  if (!publicUrl) return request;
  const { origin, href } = new URL(request.url);
  return new Request(href.replace(origin, new URL(publicUrl).origin), request);
}

/** Serves /api/auth/*: login, logout, the Google callback and the CSRF token. */
export function handleAuthRequest(request: Request): Promise<Response> {
  return Auth(withPublicOrigin(request), config);
}

/**
 * Reads the session of the current request. `cookies` extend the login and
 * belong on the response of a page.
 */
export async function readSession(): Promise<{ session: Session | null; cookies: string[] }> {
  const { headers, url } = getRequest();
  const protocol = headers.get("x-forwarded-proto") ?? new URL(url).protocol;
  const sessionUrl = createActionURL("session", protocol, headers, process.env, config);
  const response = await Auth(new Request(sessionUrl, { headers: { cookie: headers.get("cookie") ?? "" } }), config);

  // A wrong configuration answers with an error object. Never read it as a session.
  if (!response.ok) return { session: null, cookies: [] };
  return { session: (await response.json()) as Session | null, cookies: response.headers.getSetCookie() };
}

export async function getSession(): Promise<Session | null> {
  return (await readSession()).session;
}
