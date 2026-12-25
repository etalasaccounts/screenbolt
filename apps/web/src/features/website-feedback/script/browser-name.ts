/** "Safari 26". The order matters: Edge also calls itself Chrome, and Chrome calls itself Safari. */
const BROWSERS: [name: string, version: RegExp][] = [
  ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/],
  ['Opera', /OPR\/(\d+)/],
  ['Samsung Internet', /SamsungBrowser\/(\d+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
  ['Safari', /Version\/(\d+).*Safari/],
]

const SYSTEMS: [name: string, mark: RegExp][] = [
  ['iPhone', /iPhone/],
  ['iPad', /iPad/],
  ['Android', /Android/],
  ['Mac', /Mac OS X/],
  ['Windows', /Windows/],
  ['Linux', /Linux/],
]

export function readBrowserName(userAgent: string): string {
  const system = SYSTEMS.find(([, mark]) => mark.test(userAgent))?.[0]
  const browser = BROWSERS.map(([name, version]) => [name, version.exec(userAgent)?.[1]]).find(([, version]) => version)
  const name = browser?.join(' ') ?? 'Unknown browser'
  return system ? `${name} on ${system}` : name
}
