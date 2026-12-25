import { createFileRoute } from '@tanstack/react-router'

import { SignupForm } from '#/features/accounts/login/signup-form.tsx'
import { pageHead } from '#/shared/config/page-head.ts'
import { authSearchSchema, getLoginOptions } from './-login-options.ts'

export const Route = createFileRoute('/_auth/signup')({
  validateSearch: authSearchSchema,
  loaderDeps: ({ search }) => ({ callbackUrl: search.callbackUrl }),
  loader: ({ deps }) => getLoginOptions({ data: deps }),
  head: () =>
    pageHead({
      title: 'Start Recording Free with Screenbolt - Sign Up Today',
      description:
        'Create your free Screenbolt account now. Record, edit, and share your screen in seconds. No credit card required.',
      path: '/signup',
      robots: { index: false, follow: true },
    }),
  component: SignupPage,
})

function SignupPage() {
  const { googleEnabled, callbackUrl } = Route.useLoaderData()

  return (
    <>
      <h1 className="serif-title text-center text-[50px]">
        Start <em>free</em>
      </h1>
      <SignupForm googleEnabled={googleEnabled} callbackUrl={callbackUrl} />
    </>
  )
}
