import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { signOut } from '#/features/accounts/auth-client.ts'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { ConnectCard, type ConnectState } from '#/features/devices/connect-card.tsx'
import { DeviceService } from '#/features/devices/device.service.ts'
import { WorkspaceService } from '#/features/workspaces/workspace.service.ts'
import { pageHead } from '#/shared/config/page-head.ts'
import { Avatar } from '#/shared/ui/avatar.tsx'
import shore from '#/shared/ui/images/shore.jpg?w=960;1800&format=avif;webp&as=picture'
import { PhotoPage } from '#/shared/ui/photo-page.tsx'

const searchSchema = z.object({ code: z.string().optional() })

/** The page that the Chrome extension opens to ask for access. */
const getConnectPage = createServerFn()
  .validator(searchSchema)
  .handler(async ({ data: { code } }) => {
    const user = await getCurrentUser()
    if (!user) {
      const callbackUrl = code ? `/connect?${new URLSearchParams({ code })}` : '/connect'
      throw redirect({ to: '/login', search: { callbackUrl } })
    }

    const [pairing, workspace] = await Promise.all([
      code ? DeviceService.getPairing(code) : null,
      user.activeWorkspaceId ? WorkspaceService.getWorkspace(user.activeWorkspaceId) : null,
    ])
    const state: ConnectState = code ? (pairing?.status ?? 'unknown') : 'no-code'
    return {
      code: code ?? '',
      state,
      workspaceName: workspace?.name ?? 'your workspace',
      userName: user.name ?? user.email ?? 'You',
      userImage: user.avatarUrl ?? user.image,
    }
  })

export const Route = createFileRoute('/connect')({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ code: search.code }),
  loader: ({ deps }) => getConnectPage({ data: deps }),
  head: () => pageHead({ title: 'Connect a browser', robots: { index: false, follow: false } }),
  component: ConnectPage,
})

function ConnectPage() {
  const { code, state, workspaceName, userName, userImage } = Route.useLoaderData()

  function switchAccount() {
    const callbackUrl = window.location.pathname + window.location.search
    void signOut(`/login?${new URLSearchParams({ callbackUrl })}`)
  }

  return (
    <PhotoPage
      photo={shore}
      photoClassName="object-[50%_60%]"
      shade={<div className="absolute inset-0 bg-white/[.08]" />}
      logoClassName="brightness-0"
      aside={
        <span className="flex items-center gap-2.5 rounded-full bg-white py-[5px] pr-[18px] pl-[5px]">
          <Avatar name={userName} image={userImage} className="size-[34px] text-[13px]" />
          <span className="max-w-[140px] truncate">{userName}</span>
        </span>
      }
    >
      <ConnectCard
        code={code}
        initialState={state}
        workspaceName={workspaceName}
        userName={userName}
        onSwitchAccount={switchAccount}
      />
    </PhotoPage>
  )
}
