/** A point on the page, measured from its top left corner. */
export interface Point {
  x: number
  y: number
}
export interface Area extends Point {
  width: number
  height: number
}

/** A comment that is not sent yet. It stays in this browser. */
export interface Draft {
  id: string
  body: string
  pageUrl: string
  pageTitle: string
  selector: string | null
  /** Where the pin stands on the page, and in the element when that is still there. */
  spot: Point
  spotInElement: Point | null
  /** Where the pin stands in the screenshot, from 0 to 1. */
  pinX: number
  pinY: number
  screenshot: Blob | null
  /** The part of the page that the screenshot shows. */
  view: Area
  device: { browser: string; screenWidth: number; screenHeight: number }
  createdAt: number
}

const DATABASE = 'screenbolt-feedback'
const STORE = 'drafts'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<Result>(
  mode: IDBTransactionMode,
  act: (store: IDBObjectStore) => IDBRequest<Result>,
): Promise<Result> {
  const database = await open()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode)
      const request = act(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

/** A browser can refuse storage, for example in a private window. The comments then live until the page closes. */
const ignoreRefusal = (error: unknown) => console.warn('Screenbolt could not save in this browser', error)

export const drafts = {
  async list(): Promise<Draft[]> {
    const all = await run<Draft[]>('readonly', (store) => store.getAll()).catch(() => [])
    return all.sort((one, other) => one.createdAt - other.createdAt)
  },
  save: (draft: Draft) => run('readwrite', (store) => store.put(draft)).catch(ignoreRefusal),
  remove: (id: string) => run('readwrite', (store) => store.delete(id)).catch(ignoreRefusal),
}

type Key = 'token' | 'name' | 'link' | 'hint' | 'waiting' | 'mode'

/** Like crypto.randomUUID(), which a website without HTTPS does not have. */
export function makeId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80
  const text = toHex(bytes)
  return [text.slice(0, 8), text.slice(8, 12), text.slice(12, 16), text.slice(16, 20), text.slice(20)].join('-')
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

/** Small values, per website code. In memory as well, for a browser that refuses storage. */
export function openMemory(code: string) {
  const values = new Map<Key, string>()
  const nameOf = (key: Key) => `screenbolt:${code}:${key}`

  function get(key: Key): string | null {
    try {
      return values.get(key) ?? localStorage.getItem(nameOf(key))
    } catch {
      return values.get(key) ?? null
    }
  }

  function set(key: Key, value: string | null): void {
    if (value === null) values.delete(key)
    else values.set(key, value)
    try {
      if (value === null) localStorage.removeItem(nameOf(key))
      else localStorage.setItem(nameOf(key), value)
    } catch (error) {
      ignoreRefusal(error)
    }
  }

  /** The secret that stands for this visitor. */
  function token(): string {
    const known = get('token')
    if (known) return known
    const made = toHex(crypto.getRandomValues(new Uint8Array(32)))
    set('token', made)
    return made
  }

  return { get, set, token }
}

export type Memory = ReturnType<typeof openMemory>
