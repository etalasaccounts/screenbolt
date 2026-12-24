/**
 * Gives a request the address that the visitor used. The hosting platform ends
 * HTTPS and passes requests on over HTTP, with the original address in the
 * x-forwarded headers. Login cookies and OAuth callbacks need that address.
 */
export function withPublicUrl(request: Request): Request {
  const url = new URL(request.url);
  // With several proxies the header is a list, and the first one is the visitor's.
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (host) {
    url.port = "";
    url.host = host;
  }
  if (protocol === "https" || protocol === "http") url.protocol = protocol;

  return url.href === new URL(request.url).href ? request : new Request(url, request);
}
