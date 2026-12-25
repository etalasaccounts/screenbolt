/**
 * The script runs on the websites of clients, so these endpoints answer every
 * site. That is safe because they never read our login cookie: a visitor shows
 * a token of their own in a header.
 */
const HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-allow-methods': 'GET, POST',
  'access-control-max-age': '86400',
}

export function forOtherSites(response: Response): Response {
  for (const [name, value] of Object.entries(HEADERS)) response.headers.set(name, value)
  response.headers.set('cache-control', 'private, no-store')
  return response
}

/** Answers the question that a browser asks before it sends a header of ours. */
export function preflight(): Response {
  return new Response(null, { status: 204, headers: HEADERS })
}

/** The script makes 32 random bytes, written as 64 letters and digits. */
export function readVisitorToken(request: Request): string | null {
  return /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization') ?? '')?.[1] ?? null
}
