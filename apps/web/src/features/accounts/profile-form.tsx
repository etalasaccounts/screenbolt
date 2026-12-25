import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { ApiClientError, apiPatch } from '#/shared/http/api-fetch'

export function ProfileForm({ initialName, email }: { initialName: string; email: string }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(initialName)
  const [saving, setSaving] = useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || trimmed === initialName) return
    setSaving(true)
    try {
      await apiPatch('/api/user/profile', { name: trimmed })
      toast.success('Profile updated')
      queryClient.invalidateQueries()
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div>
        <label htmlFor="profile-name" className="mb-1.5 block text-[0.8125rem] font-medium text-[#090b0c]/60">
          Name
        </label>
        <input
          id="profile-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-11 w-full max-w-sm rounded-xl border border-black/[.12] bg-white px-3.5 text-[0.9375rem] outline-none focus:border-black/30"
        />
      </div>
      <div>
        <label htmlFor="profile-email" className="mb-1.5 block text-[0.8125rem] font-medium text-[#090b0c]/60">
          Email
        </label>
        <input
          id="profile-email"
          value={email}
          disabled
          className="h-11 w-full max-w-sm rounded-xl border border-black/[.08] bg-black/[.03] px-3.5 text-[0.9375rem] text-[#090b0c]/50"
        />
      </div>
      <button
        type="submit"
        disabled={saving || !name.trim() || name.trim() === initialName}
        className="flex h-10 items-center rounded-full bg-[#090b0c] px-5 text-[0.875rem] text-white transition-opacity hover:opacity-85 disabled:opacity-40"
      >
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
}
