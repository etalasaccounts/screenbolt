import { Icon } from '@iconify/react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { formatDate, formatDuration } from '#/shared/format'
import { ApiClientError, apiFetch, apiPost, apiPut } from '#/shared/http/api-fetch'

interface VideoCardData {
  id: string
  title: string
  videoUrl: string
  thumbnailUrl: string | null
  duration: number | null
  createdAt: string
  views: number
  ownerName: string
}

export function VideoCard({ video }: { video: VideoCardData }) {
  // The list comes from TanStack Query, so a change must invalidate that query.
  // router.invalidate() only reloads route loaders and would leave the old list.
  const queryClient = useQueryClient()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    function dismiss(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(video.title)
  const [busy, setBusy] = useState(false)

  async function copyLink() {
    const url = `${window.location.origin}/watch/${video.id}`
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied to clipboard')
      window.umami?.track('video-shared', { has_pin: false })
    } catch {
      toast.error('Could not copy link')
    }
    setMenuOpen(false)
  }

  async function saveTitle() {
    const trimmed = title.trim()
    if (!trimmed || trimmed === video.title) {
      setTitle(video.title)
      setRenaming(false)
      return
    }
    setBusy(true)
    try {
      await apiPut(`/api/videos/${video.id}`, { title: trimmed })
      toast.success('Title updated')
      queryClient.invalidateQueries({ queryKey: ['videos'] })
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not rename video')
      setTitle(video.title)
    } finally {
      setBusy(false)
      setRenaming(false)
    }
  }

  async function deleteVideo() {
    setBusy(true)
    try {
      await apiFetch(`/api/videos/${video.id}`, { method: 'DELETE' })
      toast.success('Video deleted')
      window.umami?.track('video-deleted')
      setConfirmDelete(false)
      await queryClient.invalidateQueries({ queryKey: ['videos'] })
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not delete video')
    } finally {
      setBusy(false)
    }
  }

  async function exportTo(provider: 'drive' | 'dropbox') {
    setMenuOpen(false)
    setBusy(true)
    try {
      await apiPost(`/api/videos/${video.id}/export`, { provider })
      toast.success(provider === 'drive' ? 'Saved to Google Drive' : 'Saved to Dropbox')
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : 'Export failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className={`group relative aspect-video rounded-3xl bg-[#090b0c] transition-transform duration-300 hover:-translate-y-0.5 ${menuOpen ? 'z-30' : ''}`}
    >
      <Link to="/watch/$id" params={{ id: video.id }} className="absolute inset-0 block overflow-hidden rounded-3xl">
        {video.thumbnailUrl ? (
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#1c1c1c,#090b0c)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
              <Icon icon="solar:play-linear" style={{ fontSize: '1.25rem' }} />
            </span>
          </div>
        )}
      </Link>

      {/* Bottom scrim -- same idea as the landing page's image cards
          (testimonials/SmartCards, analytics), text sits directly on the
          artwork instead of in a white panel below it. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-2/3 rounded-b-3xl bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

      {video.duration ? (
        <span
          className="pointer-events-none absolute top-3 left-3 z-[2] rounded-full px-2.5 py-1 text-[0.75rem] font-normal tracking-tight text-white backdrop-blur-md"
          style={{ background: 'rgba(0,0,0,.45)' }}
        >
          {formatDuration(video.duration)}
        </span>
      ) : null}

      <div ref={menuRef} className="absolute top-3 right-3 z-[3]">
        <button
          type="button"
          aria-label="Video actions"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white backdrop-blur-md transition-colors hover:bg-white/25"
          style={{ background: 'rgba(255,255,255,.15)' }}
        >
          <Icon icon="solar:menu-dots-bold" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 z-50 mt-1 w-44 rounded-2xl border border-black/[.08] bg-white/95 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,.12)] backdrop-blur-xl">
            <button
              type="button"
              onClick={copyLink}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.875rem] text-[#090b0c] hover:bg-black/[.04]"
            >
              <Icon icon="solar:link-linear" /> Copy link
            </button>
            <button
              type="button"
              onClick={() => {
                setRenaming(true)
                setMenuOpen(false)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.875rem] text-[#090b0c] hover:bg-black/[.04]"
            >
              <Icon icon="solar:pen-2-linear" /> Rename
            </button>
            <button
              type="button"
              onClick={() => exportTo('drive')}
              disabled={busy}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.875rem] text-[#090b0c] hover:bg-black/[.04]"
            >
              <Icon icon="logos:google-drive" /> Save to Drive
            </button>
            <button
              type="button"
              onClick={() => exportTo('dropbox')}
              disabled={busy}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.875rem] text-[#090b0c] hover:bg-black/[.04]"
            >
              <Icon icon="logos:dropbox" /> Save to Dropbox
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                setConfirmDelete(true)
              }}
              disabled={busy}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.875rem] text-red-600 hover:bg-red-50"
            >
              <Icon icon="solar:trash-bin-trash-linear" /> Delete
            </button>
          </div>
        )}
      </div>

      <AlertDialog.Root open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-[100] bg-black/50" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-[101] w-[min(90vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl">
            <AlertDialog.Title className="text-lg font-semibold text-[#090b0c]">Delete video?</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm text-neutral-600">
              Remove “{video.title}” from Screenbolt? This cannot be undone. A copy may remain in its storage provider.
            </AlertDialog.Description>
            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Cancel disabled={busy} className="rounded-lg px-4 py-2 text-sm hover:bg-neutral-100">
                Cancel
              </AlertDialog.Cancel>
              <button
                type="button"
                disabled={busy}
                onClick={() => void deleteVideo()}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busy ? 'Deleting…' : 'Delete video'}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>

      <div className="absolute inset-x-0 bottom-0 z-[2] p-4">
        {renaming ? (
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveTitle()
              if (e.key === 'Escape') {
                setTitle(video.title)
                setRenaming(false)
              }
            }}
            onBlur={saveTitle}
            // biome-ignore lint/a11y/noAutofocus: The field appears because the visitor asked for it.
            autoFocus
            onClick={(e) => e.preventDefault()}
            className="w-full rounded-lg border border-white/25 bg-black/40 px-2 py-1 text-[0.9375rem] font-medium text-white backdrop-blur-md outline-none"
          />
        ) : (
          <Link
            to="/watch/$id"
            params={{ id: video.id }}
            className="block truncate text-[0.9375rem] font-medium text-white hover:underline"
          >
            {video.title}
          </Link>
        )}
        <p className="mt-0.5 truncate text-[0.8125rem] text-white/60">
          {formatDate(video.createdAt)} · {video.views} {video.views === 1 ? 'view' : 'views'}
        </p>
      </div>
    </div>
  )
}
