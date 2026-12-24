import type { FetchQueryOptions, QueryClient, QueryKey } from "@tanstack/react-query";

/** Cache settings for account data, which rarely changes during a visit. */
export const accountQueryConfig = {
  staleTime: 1000 * 60 * 5, // 5 minutes
  gcTime: 1000 * 60 * 10, // 10 minutes
  refetchOnWindowFocus: false,
};

/**
 * Starts loading what a page needs as soon as its link is hovered, instead of
 * after the page opens. Does not wait, so the page can show its skeleton.
 * On the server it does nothing, because these queries call our API from the browser.
 */
export function preloadQueries<TData, TKey extends QueryKey>(
  queryClient: QueryClient,
  ...queries: FetchQueryOptions<TData, Error, TData, TKey>[]
): void {
  if (typeof window === "undefined") return;
  for (const query of queries) void queryClient.prefetchQuery(query);
}
