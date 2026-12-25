import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'

import { ApiClientError, apiFetch, apiPost, apiPut } from '#/shared/http/api-fetch.ts'

const providers = { drive: 'Google Drive', dropbox: 'Dropbox' }

/** What the owner can do with a video in the library. Every action reports how it went. */
export function useVideoActions(video: { id: string; title: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/watch/${video.id}`)
      toast.success('Link copied')
      window.umami?.track('video-shared', { has_pin: false })
    } catch {
      toast.error('Couldn’t copy the link')
    }
  }

  async function rename(title: string) {
    try {
      await apiPut(`/api/videos/${video.id}`, { title })
      await queryClient.invalidateQueries({ queryKey: ['videos'] })
      toast.success('Renamed')
    } catch {
      toast.error('Couldn’t rename that', { action: { label: 'Try again', onClick: () => void rename(title) } })
    }
  }

  async function remove() {
    try {
      await apiFetch(`/api/videos/${video.id}`, { method: 'DELETE' })
      window.umami?.track('video-deleted')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['videos'] }),
        // The sidebar counts the videos.
        queryClient.invalidateQueries({ queryKey: ['shell'] }),
      ])
      toast.success('Video deleted')
    } catch {
      toast.error('Couldn’t delete that')
    }
  }

  async function saveTo(provider: keyof typeof providers) {
    const name = providers[provider]
    const id = toast.loading(`Copying to ${name}`)
    try {
      const { url } = await apiPost<{ url?: string }>(`/api/videos/${video.id}/export`, { provider })
      toast.success(`Saved to ${name}`, {
        id,
        action: url ? { label: 'Open', onClick: () => window.open(url, '_blank', 'noopener') } : undefined,
      })
    } catch (error) {
      const needsConnection = error instanceof ApiClientError && error.status === 403
      toast.error(needsConnection ? `Connect ${name} first` : `Couldn’t copy to ${name}`, {
        id,
        action: needsConnection
          ? { label: 'Connect', onClick: () => void router.navigate({ to: '/d/settings' }) }
          : { label: 'Try again', onClick: () => void saveTo(provider) },
      })
    }
  }

  return { copyLink, rename, remove, saveTo }
}
