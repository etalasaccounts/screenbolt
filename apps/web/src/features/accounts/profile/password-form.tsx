import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { ApiClientError, apiPost } from '#/shared/http/api-fetch.ts'
import { Button } from '#/shared/ui/button.tsx'
import { TextField } from '#/shared/ui/text-field.tsx'
import { MIN_PASSWORD_LENGTH, passwordProblem } from '../password.ts'

export function PasswordForm() {
  const [isOpen, setOpen] = useState(false)
  const [isSaving, setSaving] = useState(false)
  const [errors, setErrors] = useState<{ current?: string; next?: string | null }>({})

  if (!isOpen) {
    return (
      <Button size="lg" onClick={() => setOpen(true)}>
        Change password
      </Button>
    )
  }

  async function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newPassword = String(form.get('new'))
    const problem = passwordProblem(newPassword)
    setErrors({ next: problem })
    if (problem) return

    setSaving(true)
    try {
      await apiPost('/api/user/password', { currentPassword: String(form.get('current')), newPassword })
      toast.success('Password changed')
      setOpen(false)
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'WRONG_PASSWORD') setErrors({ current: error.message })
      else toast.error('Couldn’t change your password')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={change} className="flex max-w-[420px] flex-col gap-3.5">
      <TextField
        label="Current password"
        name="current"
        type="password"
        autoComplete="current-password"
        required
        error={errors.current ?? null}
      />
      <TextField
        label={`New password, ${MIN_PASSWORD_LENGTH} characters or more`}
        name="new"
        type="password"
        autoComplete="new-password"
        required
        error={errors.next ?? null}
      />
      <Button type="submit" tone="cobalt" size="lg" disabled={isSaving} className="mt-1 self-start">
        Change password
      </Button>
    </form>
  )
}
