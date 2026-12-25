import { useQueryClient } from '@tanstack/react-query'
import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { captureThumbnail } from '#/shared/upload/capture-thumbnail.ts'
import { uploadVideo } from '#/shared/upload/chunked-upload.ts'

export interface Upload {
  id: string
  file: File
  /** A frame of the video, or null while it is not there yet. */
  previewUrl: string | null
  state: 'uploading' | 'finishing' | 'failed'
  percent: number
  error: string | null
}

interface Uploads {
  uploads: Upload[]
  start: (file: File) => void
  retry: (upload: Upload) => void
  /** Stops the upload when it is still running. */
  remove: (upload: Upload) => void
}

const UploadContext = createContext<Uploads | null>(null)

export function useUploads(): Uploads {
  const uploads = useContext(UploadContext)
  if (!uploads) throw new Error('useUploads must be used inside UploadProvider')
  return uploads
}

function isVideo(file: File): boolean {
  return file.type.startsWith('video/') || /\.(webm|mp4|mov|mkv|avi)$/i.test(file.name)
}

/** Keeps uploads running while the person moves between the pages of the app. */
export function UploadProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [uploads, setUploads] = useState<Upload[]>([])
  const running = useRef(new Map<string, AbortController>())

  const change = useCallback((id: string, changes: Partial<Upload>) => {
    setUploads((all) => all.map((upload) => (upload.id === id ? { ...upload, ...changes } : upload)))
  }, [])

  const forget = useCallback((id: string) => {
    setUploads((all) => {
      const upload = all.find((other) => other.id === id)
      if (upload?.previewUrl) URL.revokeObjectURL(upload.previewUrl)
      return all.filter((other) => other.id !== id)
    })
  }, [])

  const run = useCallback(
    async (id: string, file: File) => {
      const controller = new AbortController()
      running.current.set(id, controller)
      const { signal } = controller
      try {
        const fileUrl = URL.createObjectURL(file)
        const thumbnail = await captureThumbnail(fileUrl)
        URL.revokeObjectURL(fileUrl)
        if (signal.aborted) return
        if (thumbnail) change(id, { previewUrl: URL.createObjectURL(thumbnail) })

        await uploadVideo(file, {
          thumbnail,
          signal,
          onProgress: ({ percent, phase }) => change(id, { percent, state: phase }),
        })
        window.umami?.track('video-saved', { source: 'web' })
        // The sidebar counts the videos.
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['videos'] }),
          queryClient.invalidateQueries({ queryKey: ['shell'] }),
        ])
        forget(id)
      } catch (error) {
        if (signal.aborted) return
        change(id, { state: 'failed', error: error instanceof Error ? error.message : 'The upload stopped.' })
      } finally {
        running.current.delete(id)
      }
    },
    [change, forget, queryClient],
  )

  const value = useMemo<Uploads>(
    () => ({
      uploads,
      start(file) {
        if (!isVideo(file)) {
          toast.error('That’s not a video file')
          return
        }
        const id = crypto.randomUUID()
        setUploads((all) => [{ id, file, previewUrl: null, state: 'uploading', percent: 0, error: null }, ...all])
        void run(id, file)
      },
      retry(upload) {
        change(upload.id, { state: 'uploading', percent: 0, error: null })
        void run(upload.id, upload.file)
      },
      remove(upload) {
        running.current.get(upload.id)?.abort()
        forget(upload.id)
      },
    }),
    [uploads, run, change, forget],
  )

  return <UploadContext value={value}>{children}</UploadContext>
}
