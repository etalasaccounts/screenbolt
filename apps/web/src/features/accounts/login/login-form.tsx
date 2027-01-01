import { useQueryClient } from '@tanstack/react-query'
import { Link, useRouter } from '@tanstack/react-router'
import { type FormEvent, useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { TextField } from '#/shared/ui/text-field.tsx'
import { signInWithGoogle, signInWithPassword } from '../auth-client.ts'
import { GoogleButton } from './google-button.tsx'

interface LoginFormProps {
  googleEnabled: boolean
  callbackUrl: string
  /** Why the visitor is here, when they did not come by themselves. */
  reason: 'session-ended' | 'google-failed' | null
}

const reasons = {
  'session-ended': 'It’s been a while. Log in and you’re back where you were.',
  'google-failed': 'Google let go before you picked an account. Try again, or use your email.',
}

export function LoginForm({ googleEnabled, callbackUrl, reason }: LoginFormProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [isPending, setPending] = useState(false)

  async function logIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    setPending(true)
    try {
      if (await signInWithPassword(String(form.get('email')), String(form.get('password')))) {
        // Answers from before the login belong to a visitor without an account.
        queryClient.clear()
        await router.navigate({ href: callbackUrl })
        return
      }
      setError('Those two don’t match. Check both.')
    } catch {
      setError('That didn’t work. Try once more.')
    }
    setPending(false)
  }

  return (
    <>
      {reason && (
        <div className="mt-6">
          <Notice>{reasons[reason]}</Notice>
        </div>
      )}
      {googleEnabled && <GoogleButton onClick={() => void signInWithGoogle(callbackUrl)} />}
      <form onSubmit={logIn} className={`flex flex-col gap-3.5 ${googleEnabled ? '' : 'mt-6'}`}>
        <TextField
          label="Email"
          name="email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          required
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={error}
        />
        <Button type="submit" tone="cobalt" size="xl" disabled={isPending} className="mt-2 w-full">
          {isPending ? 'Logging you in' : 'Log in'}
        </Button>
      </form>
      <p className="text-ash mt-5 text-center text-[15px]">
        New here?{' '}
        <Link
          to="/signup"
          search={{ callbackUrl }}
          className="text-ink rounded-sm underline underline-offset-2 transition-opacity hover:opacity-70"
        >
          Create an account
        </Link>
      </p>
    </>
  )
}
