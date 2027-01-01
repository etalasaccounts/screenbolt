import { useQueryClient } from '@tanstack/react-query'
import { Link, useRouter } from '@tanstack/react-router'
import { type FormEvent, useState } from 'react'

import { ApiClientError, apiPost } from '#/shared/http/api-fetch.ts'
import { Button } from '#/shared/ui/button.tsx'
import { TextField } from '#/shared/ui/text-field.tsx'
import { signInWithGoogle, signInWithPassword } from '../auth-client.ts'
import { MIN_PASSWORD_LENGTH, passwordProblem } from '../password.ts'
import { GoogleButton } from './google-button.tsx'

export function SignupForm({ googleEnabled, callbackUrl }: { googleEnabled: boolean; callbackUrl: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [errors, setErrors] = useState<{ email?: string; password?: string | null }>({})
  const [isPending, setPending] = useState(false)

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    const problem = passwordProblem(password)
    setErrors({ password: problem })
    if (problem) return

    setPending(true)
    try {
      await apiPost('/api/auth/signup', { name: String(form.get('name')), email, password })
      window.umami?.track('signup-completed', { method: 'email' })
      if (await signInWithPassword(email, password)) {
        // Answers from before the login belong to a visitor without an account.
        queryClient.clear()
        await router.navigate({ href: callbackUrl })
      } else {
        await router.navigate({ to: '/login', search: { callbackUrl } })
      }
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 409) setErrors({ email: 'You already have an account.' })
      else setErrors({ password: 'That didn’t work. Try once more.' })
      setPending(false)
    }
  }

  return (
    <>
      {googleEnabled && (
        <GoogleButton
          onClick={() => {
            window.umami?.track('signup-completed', { method: 'google' })
            void signInWithGoogle(callbackUrl)
          }}
        />
      )}
      <form onSubmit={signUp} className={`flex flex-col gap-3.5 ${googleEnabled ? '' : 'mt-6'}`}>
        <TextField label="Full name" name="name" autoComplete="name" required />
        <TextField
          label="Email"
          name="email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          required
          error={errors.email ?? null}
        />
        <TextField
          label={`Password, ${MIN_PASSWORD_LENGTH} characters or more`}
          name="password"
          type="password"
          autoComplete="new-password"
          required
          error={errors.password ?? null}
        />
        <Button type="submit" tone="cobalt" size="xl" disabled={isPending} className="mt-2 w-full">
          {isPending ? 'Creating your account' : 'Create account'}
        </Button>
      </form>
      <p className="text-ash mt-5 text-center text-[15px]">
        Already have an account?{' '}
        <Link
          to="/login"
          search={{ callbackUrl }}
          className="text-ink rounded-sm underline underline-offset-2 transition-opacity hover:opacity-70"
        >
          Log in
        </Link>
      </p>
    </>
  )
}
