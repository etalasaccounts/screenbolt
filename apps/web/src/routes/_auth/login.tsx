import { createFileRoute } from '@tanstack/react-router'

import { LoginForm } from '#/features/accounts/login/login-form.tsx'
import { pageHead } from '#/shared/config/page-head.ts'
import { authSearchSchema, getLoginOptions } from './-login-options.ts'

export const Route = createFileRoute('/_auth/login')({
  validateSearch: authSearchSchema,
  loaderDeps: ({ search }) => ({ callbackUrl: search.callbackUrl }),
  loader: ({ deps }) => getLoginOptions({ data: deps }),
  head: () =>
    pageHead({
      title: 'Login to Screenbolt - Access Your Recordings',
      description: 'Sign in to your Screenbolt account to manage your screen recordings and shared videos.',
      path: '/login',
      robots: { index: false, follow: true },
    }),
  component: LoginPage,
})

function LoginPage() {
  const { googleEnabled, callbackUrl } = Route.useLoaderData()
  const { error, ended } = Route.useSearch()

  return (
    <>
      <h1 className="serif-title text-center text-[50px]">
        Welcome <em>back</em>
      </h1>
      <LoginForm
        googleEnabled={googleEnabled}
        callbackUrl={callbackUrl}
        reason={error ? 'google-failed' : ended ? 'session-ended' : null}
      />
    </>
  )
}
