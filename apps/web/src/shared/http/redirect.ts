/** A temporary redirect. Unlike Response.redirect(), other code can still add headers to it. */
export function redirectTo(url: string | URL): Response {
  return new Response(null, { status: 307, headers: { location: String(url) } });
}
