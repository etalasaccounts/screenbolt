// apps/web's platform shim for the shared `packages/editor` UI (see
// docs/architecture.md's "Shared code: packages/editor" section and
// docs/specs/07-shared-editor.md).
//
// packages/editor was written for the extension, so it calls `chrome.*`. This gives a plain web page
// the parts it needs. Loading and saving a video are not here: see video-source-adapter.ts and
// save-destination-adapter.ts.
//
// - i18n: the texts in messages.en.json.
// - storage.local: sessionStorage, so settings do not follow the person to another recording.
// - runtime.sendMessage: fixed answers for the few messages whose answer matters.
// - downloads: a click on <a download>.
//
// Each part is added only where it is missing, so it never replaces a real `chrome.*`.
import messagesEn from './messages.en.json'

type MessageEntry = { message: string; description?: string }
const MESSAGES = messagesEn as Record<string, MessageEntry>

const STORAGE_KEY = '__screenbolt_editor_chrome_storage_shim__'

function readStore(): Record<string, unknown> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeStore(store: Record<string, unknown>) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // sessionStorage unavailable (private mode, SSR edge case) -- settings
    // just won't persist across a reload, which is a no-op for a single
    // recording session anyway.
  }
}

function normalizeGetKeys(
  keys: string | string[] | Record<string, unknown> | null | undefined,
  store: Record<string, unknown>,
): Record<string, unknown> {
  if (keys == null) return { ...store }
  if (typeof keys === 'string') return { [keys]: store[keys] }
  if (Array.isArray(keys)) {
    const out: Record<string, unknown> = {}
    for (const k of keys) out[k] = store[k]
    return out
  }
  const out: Record<string, unknown> = {}
  for (const k of Object.keys(keys)) out[k] = k in store ? store[k] : keys[k]
  return out
}

// chrome.storage.local's real API is dual-mode: callback-style (MV2 habit,
// still used in a couple of call sites we ported as-is) and promise-style
// (MV3 default, used almost everywhere else). Support both.
function makeStorageArea() {
  return {
    get(
      keys?: string | string[] | Record<string, unknown> | null,
      callback?: (items: Record<string, unknown>) => void,
    ) {
      const result = normalizeGetKeys(keys, readStore())
      if (typeof callback === 'function') {
        callback(result)
        return undefined
      }
      return Promise.resolve(result)
    },
    set(items: Record<string, unknown>, callback?: () => void) {
      const store = readStore()
      Object.assign(store, items)
      writeStore(store)
      if (typeof callback === 'function') {
        callback()
        return undefined
      }
      return Promise.resolve()
    },
    remove(keys: string | string[], callback?: () => void) {
      const store = readStore()
      for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k]
      writeStore(store)
      if (typeof callback === 'function') {
        callback()
        return undefined
      }
      return Promise.resolve()
    },
  }
}

/** The editor waits for the answer to these. The rest only report something. */
function defaultSendMessageResponse(message: unknown): unknown {
  const type = (message as { type?: string } | null)?.type
  switch (type) {
    case 'check-review-prompt':
      return { showReview: false }
    case 'check-banner-support':
      return { bannerSupport: false }
    case 'save-to-drive':
    case 'save-to-drive-fallback':
      // The web app sends to Drive from the library, not from the editor.
      return { status: 'error', error: 'not-available-on-web' }
    default:
      return undefined
  }
}

function makeRuntime() {
  const listeners = new Set<(message: unknown, sender: unknown, sendResponse: (r?: unknown) => void) => unknown>()
  return {
    lastError: undefined as { message: string } | undefined,
    getURL(path: string) {
      // Root-relative resolves against the current origin, matching how
      // chrome-extension://<id>/<path> resolves against the extension's
      // origin -- see the packages/editor call sites that were simplified
      // to plain "/assets/..." strings for the same reason.
      return `/${String(path).replace(/^\/+/, '')}`
    },
    getManifest() {
      return { version: '0.0.0' }
    },
    sendMessage(message: unknown, callback?: (response?: unknown) => void) {
      // "open-home" is the Cancel button. The editor runs in a frame, so the page around it closes it.
      const type = (message as { type?: string } | null)?.type
      if (type === 'open-home' && typeof window !== 'undefined' && window.parent !== window) {
        window.parent.postMessage({ type: 'screenbolt-editor-discard' }, window.location.origin)
      }
      const response = defaultSendMessageResponse(message)
      if (typeof callback === 'function') {
        callback(response)
        return undefined
      }
      return Promise.resolve(response)
    },
    onMessage: {
      addListener(fn: (message: unknown, sender: unknown, sendResponse: (r?: unknown) => void) => unknown) {
        listeners.add(fn)
      },
      removeListener(fn: (message: unknown, sender: unknown, sendResponse: (r?: unknown) => void) => unknown) {
        listeners.delete(fn)
      },
    },
  }
}

function makeStorageNamespace() {
  return {
    local: makeStorageArea(),
    onChanged: {
      // Nothing else writes to this shim's storage from a separate
      // context on web (there's no background service worker), so these
      // never fire -- registering/unregistering them is still exercised
      // (same effect/cleanup code as the extension), just inert.
      addListener() {},
      removeListener() {},
    },
  }
}

function makeDownloads() {
  const listeners = new Set<(delta: unknown) => void>()
  return {
    download(options: { url: string; filename?: string; saveAs?: boolean }, callback?: (downloadId?: number) => void) {
      try {
        const a = document.createElement('a')
        a.href = options.url
        if (options.filename) a.download = options.filename
        document.body.appendChild(a)
        a.click()
        a.remove()
        callback?.(Date.now())
      } catch {
        callback?.(undefined)
      }
    },
    onChanged: {
      // The browser does not say how an <a download> click ended, so these never fire.
      addListener(fn: (delta: unknown) => void) {
        listeners.add(fn)
      },
      removeListener(fn: (delta: unknown) => void) {
        listeners.delete(fn)
      },
    },
  }
}

function makeI18n() {
  return {
    getMessage(key: string): string {
      if (key === '@@extension_id') return ''
      return MESSAGES[key]?.message ?? ''
    },
    getUILanguage() {
      return typeof navigator !== 'undefined' ? navigator.language : 'en'
    },
  }
}

type ChromeShim = {
  i18n: ReturnType<typeof makeI18n>
  storage: ReturnType<typeof makeStorageNamespace>
  runtime: ReturnType<typeof makeRuntime>
  downloads: ReturnType<typeof makeDownloads>
  tabs: { getCurrent(callback: (tab?: { id: number | null }) => void): void }
}

declare global {
  interface Window {
    chrome?: Partial<ChromeShim>
  }
}

let installed = false

/**
 * Installs the chrome.* polyfill described above, once per page, before the
 * shared <ContentState> mounts. Also seeds chrome.storage.local with
 * `lastRecordingBackendRef: { backend: "opfs" }`, which is what makes
 * ContentState's existing (unmodified) mount-time self-trigger effect --
 * written for the extension's OPFS recording backend -- call
 * `makeVideoTab()` immediately on web too, without needing a
 * chrome.runtime message from a background worker that doesn't exist here.
 * Real recording bytes are supplied through the videoSource adapter's
 * chooseReader (see video-source-adapter.ts), not through this backend ref
 * -- the ref only needs to say "opfs" to pick the right existing code path.
 */
export function installChromeShim() {
  if (typeof window === 'undefined') return
  if (!installed) {
    installed = true
    const existing = (window.chrome ?? {}) as Partial<ChromeShim>
    window.chrome = {
      i18n: existing.i18n ?? makeI18n(),
      storage: existing.storage ?? makeStorageNamespace(),
      runtime: existing.runtime ?? makeRuntime(),
      downloads: existing.downloads ?? makeDownloads(),
      tabs:
        existing.tabs ??
        ({
          getCurrent(callback: (tab?: { id: number | null }) => void) {
            callback({ id: null })
          },
        } as ChromeShim['tabs']),
    }
  }
  // Re-seed on every mount (not just first install) since each recording
  // session should start from a clean "video is ready, backend is opfs"
  // state rather than whatever a previous session left in sessionStorage.
  //
  // fileName MUST end in ".webm": ContentState.reconstructVideo() only
  // takes its "isFastWebm" fast path (trust the blob as-is, read duration
  // straight off the <video> element, skip the OPFS-recovery-era
  // probe/fix-webm-duration/mediabunny-convert pipeline entirely) when
  // backend === "opfs" AND /\.webm$/i matches this fileName. The web
  // recording flow's blob is already a complete, already-duration-fixed
  // webm (use-screen-recorder.ts's stop() runs fixWebmBlobDuration before
  // handing it off) or an mp4 (which takes its own fast path keyed off
  // blob.type instead) -- there's nothing left for the slow path to fix. A
  // fileName without a ".webm" extension here (previously plain
  // "web-recording") made every webm web recording fail that regex and
  // fall into the slow path unconditionally, which re-probes duration from
  // the blob and immediately calls mediabunny's webm->mp4 conversion just
  // to load the editor -- most of what made recordings show up as an
  // unplayable black frame with a dead transport.
  window.chrome?.storage?.local?.set({
    lastRecordingBackendRef: { backend: 'opfs', fileName: 'web-recording.webm' },
  })
}
