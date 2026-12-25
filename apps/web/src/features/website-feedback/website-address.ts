/** Turns what someone typed, such as "harborandpine.com/trips", into the host. Returns null when it is no address of a public website. */
export function readHost(input: string): string | null {
  const text = input.trim().toLowerCase()
  if (!text || /\s|@/.test(text)) return null
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  // The last part of a public name starts with a letter, so this refuses IP addresses and "localhost".
  if (url.hostname.length > 253 || !/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(url.hostname)) return null
  return url.hostname
}

const withoutWww = (host: string) => host.replace(/^www\./, '')

/** "www.harborandpine.com" and "harborandpine.com" are the same website. */
function isSameHost(one: string, other: string): boolean {
  return withoutWww(one) === withoutWww(other)
}

export function isHostOf(website: { host: string; extraHosts: string[] }, host: string): boolean {
  return [website.host, ...website.extraHosts].some((known) => isSameHost(known, host))
}

/** "staging.harbor-pine.co.uk" becomes "Harbor Pine". The team can change it. */
export function suggestName(host: string): string {
  const parts = withoutWww(host).split('.')
  const isTwoPartEnding = parts.length > 2 && /^(co|com|net|org|gov|ac)$/.test(parts.at(-2) ?? '')
  const name = parts.at(isTwoPartEnding ? -3 : -2) ?? host
  return name
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** The address of a page on one of the website's hosts, without our own parameter. */
export function readPageUrl(website: { host: string; extraHosts: string[] }, input: string): string | null {
  if (!URL.canParse(input)) return null
  const url = new URL(input)
  if (!['https:', 'http:'].includes(url.protocol) || !isHostOf(website, url.hostname)) return null
  url.searchParams.delete('feedback')
  url.username = ''
  url.password = ''
  return url.href
}
