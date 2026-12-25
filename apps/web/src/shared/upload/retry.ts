/** Repeats a request of an upload until it works, is cancelled, or cannot work. */

import { ApiClientError } from '#/shared/http/api-fetch.ts'

const MAX_ATTEMPTS = 8
const MAX_BACKOFF_MS = 30_000

/** How long to sit out an offline stretch before giving up on a part. */
const OFFLINE_WAIT_CAP_MS = 5 * 60 * 1000

/** A signal that fires on the caller's abort or after `ms`, whichever first. */
export function withTimeout(ms: number, signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(ms)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

export class UploadAbortedError extends Error {
  constructor() {
    super('Upload cancelled')
    this.name = 'UploadAbortedError'
    Object.setPrototypeOf(this, UploadAbortedError.prototype)
  }
}

export function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new UploadAbortedError()
}

/**
 * Whether another attempt could plausibly succeed. A rejected part (too large,
 * unauthorised, malformed) will be rejected identically forever, so retrying
 * it just delays the error the user needs to see.
 */
function isRetryable(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return false
  // status 0 is api-fetch's marker for "the request never completed".
  return error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(new UploadAbortedError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Park until the browser reports a connection again. Without this, a tunnel or
 * a lift burns the whole retry budget in a few seconds of instant failures.
 */
function waitForOnline(signal?: AbortSignal): Promise<void> {
  if (typeof navigator === 'undefined' || navigator.onLine !== false) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const done = () => {
      clearTimeout(cap)
      window.removeEventListener('online', done)
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }
    const onAbort = () => {
      clearTimeout(cap)
      window.removeEventListener('online', done)
      reject(new UploadAbortedError())
    }
    const cap = setTimeout(done, OFFLINE_WAIT_CAP_MS)
    window.addEventListener('online', done, { once: true })
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export async function withRetry<T>(operation: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    throwIfAborted(signal)
    try {
      return await operation()
    } catch (error) {
      if (error instanceof UploadAbortedError) throw error
      // A timeout arrives as an abort too, so tell the two apart by asking the
      // caller's own signal: only a real cancellation must skip the retry.
      throwIfAborted(signal)
      if (!isRetryable(error) || attempt === MAX_ATTEMPTS - 1) throw error
      lastError = error
      await waitForOnline(signal)
      const backoff = Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS)
      await sleep(backoff + Math.random() * 300, signal)
    }
  }
  throw lastError
}
