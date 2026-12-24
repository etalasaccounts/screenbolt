/**
 * Answers every method that an endpoint does not handle. Without it, the router
 * renders an empty page with status 200 for that method.
 */
export function methodNotAllowed(): Response {
  return new Response(null, { status: 405 });
}
