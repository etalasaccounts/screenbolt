import '#/shared/config/zod.ts'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { getGlobalStartContext } from '@tanstack/react-start'

import { ErrorPage } from '#/features/site-layout/error-page.tsx'
import { NotFoundPage } from '#/features/site-layout/not-found-page.tsx'
import { routeTree } from './routeTree.gen.ts'

export function getRouter() {
  // One per page load in the browser, and one per request on the server, so that
  // visitors never share data.
  const queryClient = new QueryClient()
  const nonce = getGlobalStartContext()?.nonce

  return createRouter({
    routeTree,
    context: { queryClient },
    // Marks the scripts that the server writes into the page. See src/start.ts.
    ...(nonce && { ssr: { nonce } }),
    // biome-ignore lint/correctness/noComponentHookFactories: The router needs one query client for each request.
    Wrap: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
    scrollRestoration: true,
    defaultPreload: 'intent',
    // Shows the skeleton of a slow page soon after the click, and only as long as it is needed.
    defaultPendingMs: 150,
    defaultPendingMinMs: 0,
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: ErrorPage,
    // The router's own format writes text as JSON, so `?t=5` would become a number
    // and `?code="5"` would gain quotes. Links that are already shared use plain text.
    parseSearch: (search) => Object.fromEntries(new URLSearchParams(search)),
    stringifySearch: (search) => {
      const entries = Object.entries(search).filter(([, value]) => value !== undefined)
      const query = new URLSearchParams(entries.map(([key, value]) => [key, String(value)])).toString()
      return query ? `?${query}` : ''
    },
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
