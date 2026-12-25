import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { WorkspaceService } from '#/features/workspaces/workspace.service.ts'
import { pageHead } from '#/shared/config/page-head.ts'
import { ApiError } from '#/shared/http/errors.ts'
import inviteExpired from '#/shared/ui/art/invite-expired.svg'
import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import hill from '#/shared/ui/images/hill.jpg?w=960;1800&format=avif;webp&as=picture'
import { MessagePage } from '#/shared/ui/message-page.tsx'
import { PhotoPage } from '#/shared/ui/photo-page.tsx'

const tokenSchema = z.object({ token: z.string() })

/** Who asks the visitor into which workspace. Null when the link stopped working. */
const getInvite = createServerFn()
  .validator(tokenSchema)
  .handler(async ({ data: { token } }) => {
    if (!(await getCurrentUser())) throw redirect({ to: '/login', search: { callbackUrl: `/invite/${token}` } })
    return WorkspaceService.getInvitePreview(token)
  })

const acceptInvite = createServerFn({ method: 'POST' })
  .validator(tokenSchema)
  .handler(async ({ data: { token } }) => {
    const user = await getCurrentUser()
    if (!user) throw redirect({ to: '/login', search: { callbackUrl: `/invite/${token}` } })
    try {
      await WorkspaceService.acceptInvite(token, user.id)
      return { isJoined: true }
    } catch (error) {
      if (error instanceof ApiError) return { isJoined: false }
      throw error
    }
  })

export const Route = createFileRoute('/invite/$token')({
  loader: ({ params }) => getInvite({ data: params }),
  head: () => pageHead({ title: 'Invite', robots: { index: false, follow: false } }),
  component: InvitePage,
})

function InvitePage() {
  const invite = Route.useLoaderData()
  const params = Route.useParams()
  const [state, setState] = useState<'idle' | 'joining' | 'expired' | 'failed'>('idle')

  async function join() {
    setState('joining')
    try {
      const { isJoined } = await acceptInvite({ data: params })
      // A full page load, because everything in memory belongs to the previous workspace.
      if (isJoined) window.location.assign('/d')
      else setState('expired')
    } catch {
      setState('failed')
    }
  }

  if (!invite || state === 'expired') {
    return (
      <MessagePage
        art={inviteExpired}
        title={
          <>
            This invite <em>has run out</em>
          </>
        }
        text="Ask whoever sent it for a new link."
      >
        <Link to="/d" className={buttonStyle({ tone: 'cobalt', size: 'lg' })}>
          Go to your workspace
        </Link>
      </MessagePage>
    )
  }

  const inviter = invite.inviterName ?? 'Someone'
  return (
    <PhotoPage
      photo={hill}
      photoClassName="object-[50%_60%]"
      shade={<div className="absolute inset-0 bg-linear-to-b from-[rgb(4_24_42/.28)] to-transparent to-30%" />}
    >
      <div className="flex flex-col items-center text-center">
        <Avatar name={inviter} image={invite.inviterImage} className="mb-5 size-[72px] text-[26px]" />
        <h1 className="serif-title text-[44px] [overflow-wrap:anywhere] md:text-[52px]">
          Join <em>{invite.workspaceName}?</em>
        </h1>
        <p className="text-ash mt-3.5 mb-[26px] text-[17px] leading-[1.45]">
          {inviter} invited you. You’ll see the videos of everyone in it.
        </p>
        <Button tone="cobalt" size="xl" disabled={state === 'joining'} onClick={join} className="w-full">
          {state === 'joining' ? 'Joining' : 'Join'}
        </Button>
        {state === 'failed' && (
          <p role="alert" className="text-danger mt-3 text-[15px]">
            That didn’t work. Try once more.
          </p>
        )}
        <Link to="/d" className={buttonStyle({ tone: 'plain', className: 'mt-2 -mb-3 w-full' })}>
          Not now
        </Link>
      </div>
    </PhotoPage>
  )
}
