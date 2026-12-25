import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'

import { formatDay } from '#/shared/format.ts'
import { apiPost } from '#/shared/http/api-fetch.ts'

/** The link that lets anyone join the workspace. Loaded with the page, because a browser only copies right after a click. */
export function useInviteLink(workspaceId: string, isEnabled: boolean) {
  const { data, isError, refetch } = useQuery({
    queryKey: ['workspace-invite', workspaceId],
    queryFn: async () => {
      const { token, expiresAt } = await apiPost<{ token: string; expiresAt: string }>('/api/workspace/invite', {})
      return { url: `${window.location.origin}/invite/${token}`, expiresAt }
    },
    staleTime: 60_000,
    enabled: isEnabled,
  })

  async function copy() {
    if (!data) return
    try {
      await navigator.clipboard.writeText(data.url)
      toast.success(`Invite link copied. Works until ${formatDay(data.expiresAt)}, for as many people as you like.`)
    } catch {
      toast.error('Couldn’t copy the link')
    }
  }

  return { invite: data, isError, refetch, copy }
}
