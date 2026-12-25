// Keeps a recording in the browser until it is saved, so that a crash or a closed tab does not lose it.
// Everything here is a safety net: when the browser refuses, recording goes on without it.

import { fixWebmBlobDuration } from '../capture/fix-webm-duration.ts'
import type { Take } from '../recording-request.ts'

export interface UnsavedRecording {
  id: string
  viewerId: string
  createdAt: Date
  seconds: number
}

interface Chunk {
  recordingId: string
  data: Blob
}

const DATABASE = 'screenbolt'
const lockName = (id: string) => `recording-${id}`

function settled<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function open(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE, 1)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('recordings', { keyPath: 'id' })
    request.result.createObjectStore('chunks', { autoIncrement: true }).createIndex('recordingId', 'recordingId')
  }
  return settled(request)
}

/** Runs `work` on both stores, and closes the database after it. */
async function inStores<T>(
  mode: IDBTransactionMode,
  work: (recordings: IDBObjectStore, chunks: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const database = await open()
  try {
    const transaction = database.transaction(['recordings', 'chunks'], mode)
    return await work(transaction.objectStore('recordings'), transaction.objectStore('chunks'))
  } finally {
    database.close()
  }
}

export interface Safety {
  id: string
  add: (data: Blob, elapsedMs: number) => void
  /** The recording is no longer in use here. It stays in the browser. */
  release: () => void
}

/** Starts to keep a recording. Other tabs leave it alone until `release`. */
export function keepRecording(viewerId: string): Safety {
  const id = crypto.randomUUID()
  const createdAt = new Date()
  let release = () => {}
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  void navigator.locks?.request(lockName(id), () => released).catch(() => {})

  return {
    id,
    add(data, elapsedMs) {
      const recording: UnsavedRecording = { id, viewerId, createdAt, seconds: elapsedMs / 1000 }
      const chunk: Chunk = { recordingId: id, data }
      inStores('readwrite', async (recordings, chunks) => {
        await Promise.all([settled(recordings.put(recording)), settled(chunks.add(chunk))])
      }).catch(() => {})
    },
    release,
  }
}

/** The newest recording that this person made and did not save, or null. */
export async function findUnsaved(viewerId: string): Promise<UnsavedRecording | null> {
  try {
    const all: UnsavedRecording[] = await inStores('readonly', (recordings) => settled(recordings.getAll()))
    const locks = await navigator.locks?.query()
    const inUse = new Set(locks?.held?.map(({ name }) => name))
    const own = all.filter((recording) => recording.viewerId === viewerId && !inUse.has(lockName(recording.id)))
    return own.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null
  } catch {
    return null
  }
}

export async function readUnsaved({ id, seconds }: UnsavedRecording): Promise<Take | null> {
  const chunks: Chunk[] = await inStores('readonly', (_, store) => settled(store.index('recordingId').getAll(id)))
  const [first] = chunks
  if (!first) return null
  const type = first.data.type.replace(/;.*$/, '')
  const blob = new Blob(
    chunks.map(({ data }) => data),
    { type },
  )
  return { blob: await fixWebmBlobDuration(blob, seconds * 1000), seconds }
}

export async function forgetRecording(id: string): Promise<void> {
  try {
    await inStores('readwrite', async (recordings, chunks) => {
      const keys = await settled(chunks.index('recordingId').getAllKeys(id))
      await Promise.all([settled(recordings.delete(id)), ...keys.map((key) => settled(chunks.delete(key)))])
    })
  } catch {
    // It comes up again as an unsaved recording, which is the safe side.
  }
}
