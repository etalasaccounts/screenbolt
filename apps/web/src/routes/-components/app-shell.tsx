import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { signOut } from '#/features/accounts/auth-client.ts'
import { SessionEnded } from '#/features/accounts/session-ended.tsx'
import { MobileHeader } from '#/features/site-layout/mobile-header.tsx'
import { Sidebar } from '#/features/site-layout/sidebar.tsx'
import { UploadButton } from '#/features/videos/upload/upload-button.tsx'
import { UploadProvider } from '#/features/videos/upload/upload-provider.tsx'
import { apiPost } from '#/shared/http/api-fetch.ts'
import { AppToaster } from '#/shared/ui/app-toaster.tsx'
import { UploadIcon } from '#/shared/ui/icons.tsx'
import { OfflineToast } from '#/shared/ui/offline-toast.tsx'
import type { Shell } from './shell-query.ts'

interface AppShellProps {
  shell: Shell
  /** Stands at the top of a phone. Uploading, unless the page has something better. */
  mobileAction?: ReactNode
  children: ReactNode
}

export function AppShell({ shell, mobileAction, children }: AppShellProps) {
  const router = useRouter()
  const queryClient = useQueryClient()

  async function openWorkspace(workspace: { id: string; name: string }) {
    await apiPost('/api/workspace/switch', { workspaceId: workspace.id })
    // Everything in memory belongs to the previous workspace, so load it again.
    await Promise.all([queryClient.resetQueries(), router.navigate({ to: '/d' })])
  }

  const menu = {
    ...shell,
    onSignOut: () => void signOut(),
    async onSwitchWorkspace(workspace: { id: string; name: string }) {
      const opening = toast.loading(`Opening ${workspace.name}`)
      try {
        await openWorkspace(workspace)
      } catch {
        toast.error(`Couldn’t open ${workspace.name}`)
      } finally {
        toast.dismiss(opening)
      }
    },
    async onCreateWorkspace(name: string) {
      try {
        const { workspace } = await apiPost<{ workspace: { id: string; name: string } }>('/api/workspace', { name })
        await openWorkspace(workspace)
      } catch {
        toast.error('Couldn’t create that workspace')
      }
    },
  }

  return (
    <UploadProvider>
      <div className="text-ink md:bg-fog flex min-h-dvh flex-col bg-white md:flex-row">
        <Sidebar {...menu} />
        <MobileHeader
          {...menu}
          actions={
            mobileAction ?? (
              <UploadButton size="icon" aria-label="Upload a video" onPicked={() => void router.navigate({ to: '/d' })}>
                <UploadIcon />
              </UploadButton>
            )
          }
        />
        <main className="min-w-0 flex-1 bg-white px-4 pt-2 pb-28 md:my-2.5 md:mr-2.5 md:rounded-[32px] md:px-9 md:pt-[34px] md:pb-11">
          {children}
        </main>
      </div>
      <AppToaster />
      <SessionEnded />
      <OfflineToast />
    </UploadProvider>
  )
}
