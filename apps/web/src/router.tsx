import { createRouter } from "@tanstack/react-router";

import { ErrorPage } from "#/features/site-layout/error-page";
import { NotFoundPage } from "#/features/site-layout/not-found-page";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: ErrorPage,
    // The router's own format writes text as JSON, so `?t=5` would become a number
    // and `?code="5"` would gain quotes. Links that are already shared use plain text.
    parseSearch: (search) => Object.fromEntries(new URLSearchParams(search)),
    stringifySearch: (search) => {
      const entries = Object.entries(search).filter(([, value]) => value !== undefined);
      const query = new URLSearchParams(entries.map(([key, value]) => [key, String(value)])).toString();
      return query ? `?${query}` : "";
    },
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
