import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { ApiClientError, apiPut } from '#/shared/http/api-fetch'

// Click-to-rename title on /watch/$id, editable for the video's owner only.
// The page reads the video in its route loader, and the library in a query, so
// a new title refreshes both.
export function VideoTitle({
  videoId,
  title: initialTitle,
  editable,
}: {
  videoId: string
  title: string
  editable: boolean
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(initialTitle)
  const [busy, setBusy] = useState(false)

  async function saveTitle() {
    const trimmed = title.trim()
    if (!trimmed || trimmed === initialTitle) {
      setTitle(initialTitle)
      setRenaming(false)
      return
    }
    setBusy(true)
    try {
      await apiPut(`/api/videos/${videoId}`, { title: trimmed })
      toast.success('Title updated')
      router.invalidate()
      queryClient.invalidateQueries({ queryKey: ['videos'] })
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not rename video')
      setTitle(initialTitle)
    } finally {
      setBusy(false)
      setRenaming(false)
    }
  }

  if (!editable) {
    return <h1 className="text-[1.5rem] leading-tight font-normal tracking-tight md:text-[1.75rem]">{initialTitle}</h1>
  }

  if (renaming) {
    return (
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') saveTitle()
          if (e.key === 'Escape') {
            setTitle(initialTitle)
            setRenaming(false)
          }
        }}
        onBlur={saveTitle}
        // biome-ignore lint/a11y/noAutofocus: The field appears because the visitor asked for it.
        autoFocus
        disabled={busy}
        className="w-full rounded-lg border border-black/[.15] bg-white px-2 py-1 text-[1.5rem] leading-tight font-normal tracking-tight outline-none md:text-[1.75rem]"
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setRenaming(true)}
      title="Click to rename"
      className="rounded-lg text-left text-[1.5rem] leading-tight font-normal tracking-tight transition-colors hover:bg-black/[.04] md:text-[1.75rem]"
    >
      {initialTitle}
    </button>
  )
}
