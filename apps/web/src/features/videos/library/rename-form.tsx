import { type FormEvent, useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'

interface RenameFormProps {
  title: string
  onSave: (title: string) => Promise<void>
  onClose: () => void
}

/** Takes the place of the title. Escape leaves the title as it was. */
export function RenameForm({ title, onSave, onClose }: RenameFormProps) {
  const [isSaving, setSaving] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const newTitle = String(new FormData(event.currentTarget).get('title')).trim()
    if (newTitle && newTitle !== title) {
      setSaving(true)
      await onSave(newTitle)
    }
    onClose()
  }

  return (
    <form
      onSubmit={save}
      className="mt-2.5 flex gap-1.5 rounded-full py-1 pr-1 pl-4 shadow-[inset_0_0_0_2px_var(--color-cobalt)]"
    >
      <input
        name="title"
        aria-label="New name"
        defaultValue={title}
        maxLength={200}
        // biome-ignore lint/a11y/noAutofocus: The field appears because the person asked for it.
        autoFocus
        onFocus={(event) => event.target.select()}
        onKeyDown={(event) => event.key === 'Escape' && onClose()}
        className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none"
      />
      <Button type="submit" tone="cobalt" disabled={isSaving}>
        Save
      </Button>
    </form>
  )
}
