import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";

import { readSession } from "#/features/accounts/auth";
import { isPublicPath } from "#/features/accounts/public-paths";

/** Sends visitors without a session from a protected page to /login. Endpoints check the session themselves. */
const pageLogin = createMiddleware().server(async ({ next, request, handlerType }) => {
  const url = new URL(request.url);
  const isFile = url.pathname.includes(".");
  if (handlerType === "serverFn" || isFile || url.pathname.startsWith("/api")) return next();

  const { session, cookies } = await readSession();
  if (!session?.user && !isPublicPath(url.pathname)) {
    const location = `/login?${new URLSearchParams({ callbackUrl: url.href })}`;
    return new Response(null, { status: 307, headers: { location } });
  }

  const result = await next();
  for (const cookie of cookies) result.response.headers.append("set-cookie", cookie);
  return result;
});

const csrf = createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === "serverFn" });

export const startInstance = createStart(() => ({ requestMiddleware: [csrf, pageLogin] }));
