const PUBLIC_PATHS = ["/", "/login", "/signup", "/terms", "/privacy", "/blogs"];
const PUBLIC_PREFIXES = ["/blogs/", "/watch/", "/embed/", "/invite/"];

/** Pages that a visitor without an account can open. Every other page redirects to /login. */
export function isPublicPath(pathname: string): boolean {
  // The build asks for "/privacy/" when it renders /privacy to a file.
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  return PUBLIC_PATHS.includes(path) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}
