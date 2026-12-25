import { useCallback, useEffect, useRef, useState } from 'react'

import { apiPut } from '#/shared/http/api-fetch.ts'
import { captureThumbnail } from '#/shared/upload/capture-thumbnail.ts'
import { uploadVideo } from '#/shared/upload/chunked-upload.ts'
import type { RecordingUsage, Take } from '../recording-request.ts'
import { type Problem, problemOf, secondsOver, timeLeft } from './saving-state.ts'

type Saving =
  | { name: 'uploading'; percent: number; left: string | null }
  | { name: 'finishing' }
  | { name: 'problem'; problem: Problem }

interface SavingOptions {
  take: Take
  usage: RecordingUsage | null
  loadUsage: () => Promise<RecordingUsage>
  onSaved: (videoId: string) => Promise<void>
}

const start: Saving = { name: 'uploading', percent: 0, left: null }

/** A name for the file. The server names a video without a title after the date. */
function fileOf({ blob }: Take): File {
  return new File([blob], `recording.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: blob.type })
}

/** Uploads a recording right away, and again when the reason that it failed is gone. */
export function useSaving({ take, usage, loadUsage, onSaved }: SavingOptions) {
  const [saving, setSaving] = useState<Saving>(start)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [currentUsage, setCurrentUsage] = useState(usage)
  const thumbnail = useRef<Promise<Blob | null> | null>(null)
  const title = useRef(take.title ?? '')
  const isRunning = useRef(false)

  const save = useCallback(
    async (known: RecordingUsage | null) => {
      if (isRunning.current) return
      if (secondsOver(take.seconds, known) > 0) {
        setSaving({ name: 'problem', problem: 'too-long' })
        return
      }
      isRunning.current = true
      setSaving(start)
      const startedAt = performance.now()
      const sentTitle = title.current.trim()
      let savedId: string
      try {
        const { video } = await uploadVideo(fileOf(take), {
          ...(sentTitle && { title: sentTitle }),
          durationSeconds: take.seconds,
          thumbnail: await thumbnail.current,
          onProgress({ percent, phase }) {
            if (phase === 'finishing') setSaving({ name: 'finishing' })
            else setSaving({ name: 'uploading', percent, left: timeLeft(percent, performance.now() - startedAt) })
          },
        })
        // The person may have typed another name during the upload.
        const newTitle = title.current.trim()
        if (newTitle && newTitle !== sentTitle) {
          // The video is safe. The page that opens next lets them rename it again.
          await apiPut(`/api/videos/${video.id}`, { title: newTitle }).catch(() => {})
        }
        savedId = video.id
      } catch (error) {
        const latest = await loadUsage().catch(() => null)
        setCurrentUsage(latest)
        setSaving({ name: 'problem', problem: problemOf(error, take.seconds, latest) })
        return
      } finally {
        isRunning.current = false
      }
      await onSaved(savedId)
    },
    [take, loadUsage, onSaved],
  )

  const saveRef = useRef(save)
  saveRef.current = save

  // biome-ignore lint/correctness/useExhaustiveDependencies: Once for each recording. Later tries have their own reasons.
  useEffect(() => {
    let previewed: string | null = null
    const takeUrl = URL.createObjectURL(take.blob)
    const picture = captureThumbnail(takeUrl)
    thumbnail.current = picture
    void picture.then((image) => {
      URL.revokeObjectURL(takeUrl)
      if (image) previewed = URL.createObjectURL(image)
      setPreviewUrl(previewed)
    })
    void saveRef.current(usage)
    return () => {
      if (previewed) URL.revokeObjectURL(previewed)
    }
  }, [take])

  // They log in, delete a video or go Premium in another tab, and come back to this one.
  const problem = saving.name === 'problem' ? saving.problem : null
  useEffect(() => {
    if (!problem) return
    async function tryAgain() {
      const latest = await loadUsage().catch(() => null)
      const isFull = latest !== null && latest.maxVideos !== null && latest.videoCount >= latest.maxVideos
      if (latest && !isFull) await saveRef.current(latest)
    }
    const event = problem === 'failed' ? 'online' : 'focus'
    window.addEventListener(event, tryAgain)
    return () => window.removeEventListener(event, tryAgain)
  }, [problem, loadUsage])

  return {
    saving,
    previewUrl,
    usage: currentUsage,
    retry: () => void save(currentUsage),
    rename(next: string) {
      title.current = next
    },
  }
}
