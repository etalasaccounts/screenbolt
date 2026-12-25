import { connect, type Visit } from './api.ts'
import { FeedbackApp } from './app.ts'
import { dialog } from './cards.ts'
import { make } from './dom.ts'
import { openMemory } from './store.ts'
import { STYLES } from './styles.ts'

/**
 * Runs on the websites of clients, from one line of code:
 * <script async src="https://screenbolt.com/feedback.js" data-site="..."></script>
 * It must never break that website, so every failure ends in silence.
 */

const FONTS = [
  { family: 'Screenbolt Sans', file: 'inter-tight', descriptors: { weight: '100 900' } },
  { family: 'Screenbolt Serif', file: 'instrument-serif', descriptors: {} },
  { family: 'Screenbolt Serif', file: 'instrument-serif-italic', descriptors: { style: 'italic' } },
]

/** A website can refuse fonts of other servers. The system font takes over then. */
function loadFonts(origin: string): void {
  for (const { family, file, descriptors } of FONTS) {
    const font = new FontFace(family, `url(${origin}/feedback-fonts/${file}.woff2)`, {
      ...descriptors,
      display: 'swap',
    })
    document.fonts.add(font)
  }
}

function openRoot(): { host: HTMLElement; root: HTMLElement } {
  const host = make('div', { attributes: { 'data-screenbolt': true } })
  const shadow = host.attachShadow({ mode: 'open' })
  const sheet = new CSSStyleSheet()
  // A sheet made here works where the website forbids style elements.
  sheet.replaceSync(STYLES)
  shadow.adoptedStyleSheets = [sheet]
  const root = make('div', { class: 'root' })
  shadow.append(root)
  // The website must not react to what someone types here.
  for (const type of ['keydown', 'keyup', 'keypress']) host.addEventListener(type, (event) => event.stopPropagation())
  document.body.append(host)
  return { host, root }
}

async function start(script: HTMLScriptElement): Promise<void> {
  const code = script.dataset.site
  if (!code || window.top !== window) return
  const { origin } = new URL(script.src)
  const memory = openMemory(code)
  const isFromLink = new URLSearchParams(location.search).get('feedback') === 'on'
  if (isFromLink) memory.set('link', 'on')

  const api = connect(origin, code, memory.token)
  const visit: Visit = await api.visit()
  if (visit.state === 'unknown') return
  if (visit.state === 'off') {
    if (!isFromLink) return
    loadFonts(origin)
    const { host, root } = openRoot()
    const close = () => host.remove()
    const text = `Ask ${visit.workspaceName} for the new one.`
    root.append(dialog('This link', 'is switched off', text, [{ look: 'fog', label: 'Close', onClick: close }]))
    return
  }
  if (visit.audience === 'link' && !memory.get('link')) return

  loadFonts(origin)
  await new FeedbackApp({ ...openRoot(), origin, api, memory }).start()
}

const script = document.currentScript ?? document.querySelector('script[data-site][src*="/feedback.js"]')
if (script instanceof HTMLScriptElement && !document.querySelector('[data-screenbolt]')) {
  const run = () => void start(script).catch((error) => console.warn('Screenbolt could not start', error))
  if (document.body) run()
  else addEventListener('DOMContentLoaded', run, { once: true })
}
