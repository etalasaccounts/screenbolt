import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '#/shared/ui/button.tsx'
import type { Website } from '../../types.ts'
import { useWebsiteActions } from '../use-websites.ts'

export function WebsiteNameForm({ website }: { website: Website }) {
  const { update } = useWebsiteActions(website.id)
  const [name, setName] = useState(website.name)
  const [isSaving, setSaving] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    if (await update({ name: name.trim() })) toast.success('Saved')
    setSaving(false)
  }

  return (
    <form onSubmit={save} className="flex flex-wrap gap-2">
      <input
        aria-label="Website name"
        maxLength={100}
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="focus-visible:border-cobalt bg-fog h-[52px] min-w-0 flex-[1_1_240px] rounded-[18px] border-2 border-transparent px-[18px] text-base outline-none"
      />
      <Button type="submit" tone="ink" size="lg" disabled={isSaving || !name.trim() || name.trim() === website.name}>
        {isSaving ? 'Saving' : 'Save'}
      </Button>
    </form>
  )
}
