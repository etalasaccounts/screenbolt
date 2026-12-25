import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { apiPut } from '#/shared/http/api-fetch.ts'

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
      toast.success('Renamed')
      router.invalidate()
      queryClient.invalidateQueries({ queryKey: ['videos'] })
    } catch {
      toast.error('Couldn’t rename that')
      setTitle(initialTitle)
    } finally {
      setBusy(false)
      setRenaming(false)
    }
  }

  if (!editable) {
    return <h1 className="serif-title text-[36px] [overflow-wrap:anywhere] md:text-[42px]">{initialTitle}</h1>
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
        aria-label="Name of the video"
        className="serif-title bg-fog outline-cobalt -mx-3 -my-1 w-[calc(100%+24px)] rounded-[18px] px-3 py-1 text-[36px] outline-2 md:text-[42px]"
      />
    )
  }

  return (
    <h1>
      <button
        type="button"
        onClick={() => setRenaming(true)}
        title="Click to rename"
        className="serif-title hover:bg-fog focus-visible:outline-cobalt -mx-3 -my-1 cursor-text rounded-[18px] px-3 py-1 text-left text-[36px] [overflow-wrap:anywhere] transition-colors focus-visible:outline-2 md:text-[42px]"
      >
        {initialTitle}
      </button>
    </h1>
  )
}
