import { useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { apiPatch } from '#/shared/http/api-fetch.ts'
import { Button } from '#/shared/ui/button.tsx'

export function NameForm({ initialName }: { initialName: string }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setSaving] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('It needs a name.')
      return
    }
    setError(null)
    setSaving(true)
    try {
      await apiPatch('/api/workspace', { name: name.trim() })
      // The name also stands in the sidebar.
      await queryClient.invalidateQueries({ queryKey: ['shell'] })
      toast.success('Saved')
    } catch {
      setError('That didn’t save. Try once more.')
    }
    setSaving(false)
  }

  return (
    <form onSubmit={save} noValidate>
      <div className="flex flex-wrap gap-2">
        <input
          aria-label="Workspace name"
          aria-invalid={error ? true : undefined}
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={`focus-visible:border-cobalt h-[52px] min-w-0 flex-[1_1_240px] rounded-[18px] border-2 px-[18px] text-base outline-none ${error ? 'bg-blush border-[#e5352b]' : 'bg-fog border-transparent'}`}
        />
        <Button type="submit" tone="ink" size="lg" disabled={isSaving || name.trim() === initialName}>
          {isSaving ? 'Saving' : 'Save'}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-danger mx-[18px] mt-2 text-[15px] leading-[1.45]">
          {error}
        </p>
      )}
    </form>
  )
}
