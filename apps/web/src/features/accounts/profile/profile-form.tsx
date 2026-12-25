import { useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { apiPatch } from '#/shared/http/api-fetch.ts'
import { Button } from '#/shared/ui/button.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { TextField } from '#/shared/ui/text-field.tsx'

export function ProfileForm({ initialName, email }: { initialName: string; email: string }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(initialName)
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle')

  async function save(event: FormEvent) {
    event.preventDefault()
    setState('saving')
    try {
      await apiPatch('/api/user/profile', { name: name.trim() })
      // The name also stands in the sidebar, on videos and in the list of people.
      void queryClient.invalidateQueries()
      setState('idle')
      toast.success('Saved')
    } catch {
      setState('failed')
    }
  }

  return (
    <form onSubmit={save}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-[1_1_240px]">
          <TextField
            label="Name"
            autoComplete="name"
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="flex-[1_1_240px]">
          <TextField label="Email, can’t be changed" type="email" value={email} readOnly />
        </div>
        <Button
          type="submit"
          tone="ink"
          size="lg"
          disabled={state === 'saving' || !name.trim() || name.trim() === initialName}
        >
          {state === 'saving' ? 'Saving' : 'Save'}
        </Button>
      </div>
      {state === 'failed' && (
        <div className="mt-3">
          <Notice tone="error">That didn’t save. Try once more.</Notice>
        </div>
      )}
    </form>
  )
}
