import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { PasswordForm } from '#/features/accounts/profile/password-form.tsx'
import { PhotoForm } from '#/features/accounts/profile/photo-form.tsx'
import { ProfileForm } from '#/features/accounts/profile/profile-form.tsx'
import { currentUserQuery, useCurrentUser } from '#/features/accounts/profile/use-current-user.ts'
import { CloudConnections } from '#/features/cloud-storage/cloud-connections.tsx'
import { cloudConnectionsQuery } from '#/features/cloud-storage/use-cloud-connections.ts'
import { DeviceList } from '#/features/devices/device-list.tsx'
import { deviceTokensQuery } from '#/features/devices/use-device-tokens.ts'
import { preloadQueries } from '#/shared/http/query-config.ts'
import didNotLoad from '#/shared/ui/art/did-not-load.svg'
import { Button } from '#/shared/ui/button.tsx'
import { Message } from '#/shared/ui/message.tsx'
import { Section } from '#/shared/ui/section.tsx'
import { SettingsHeader } from './-components/settings-header.tsx'

export const Route = createFileRoute('/d/settings/')({
  // Google and Dropbox send the person back here with one of these.
  validateSearch: z.object({ connected: z.string().optional(), error: z.string().optional() }),
  loader: ({ context: { queryClient } }) => {
    preloadQueries(queryClient, currentUserQuery)
    preloadQueries(queryClient, deviceTokensQuery)
    preloadQueries(queryClient, cloudConnectionsQuery)
  },
  component: AccountPage,
})

function AccountPage() {
  const { error } = Route.useSearch()
  const { data: user, isError, refetch } = useCurrentUser()

  if (isError) {
    return (
      <Message
        art={didNotLoad}
        title={
          <>
            Your account <em>didn’t load</em>
          </>
        }
        text="This is on our side, or your internet."
      >
        <Button tone="cobalt" size="lg" onClick={() => void refetch()}>
          Try again
        </Button>
      </Message>
    )
  }

  return (
    <div className="mx-auto max-w-[860px]">
      <SettingsHeader page="account" />
      {user ? (
        <section className="mt-8">
          <PhotoForm name={user.name ?? user.email ?? 'You'} image={user.avatarUrl ?? user.image} />
          <ProfileForm initialName={user.name ?? ''} email={user.email ?? ''} />
        </section>
      ) : (
        <div role="status" aria-label="Loading your account" className="mt-8 animate-pulse">
          <div className="bg-mist size-[84px] rounded-full" />
          <div className="bg-mist mt-6 h-[52px] rounded-[18px]" />
        </div>
      )}
      {user?.hasPassword && (
        <Section title="Password" text="You’ll stay logged in on this browser.">
          <PasswordForm />
        </Section>
      )}
      <Section title="Save a copy" text="Send recordings to a drive you already use.">
        <CloudConnections error={error} />
      </Section>
      <Section title="Browsers" text="Remove any you don’t recognize.">
        <DeviceList />
      </Section>
    </div>
  )
}
