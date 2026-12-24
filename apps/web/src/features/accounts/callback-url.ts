/**
 * Where to go after login. Accepts only a path on this site, such as
 * "/connect?code=...". Any other address could send a visitor to another site.
 */
export function safeCallbackUrl(url: string | undefined): string {
  if (!url || !url.startsWith("/") || url.startsWith("//")) return "/home";
  return url;
}
