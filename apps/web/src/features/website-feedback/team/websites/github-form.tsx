import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '#/shared/ui/button.tsx'
import { readGithubRepository } from '../../github-repository.ts'
import type { Website } from '../../types.ts'
import { useWebsiteActions } from '../use-websites.ts'

/** The repository that "Send to GitHub" opens an issue in. An empty field removes it. */
export function GithubForm({ website }: { website: Website }) {
  const { update } = useWebsiteActions(website.id)
  const saved = website.githubRepository ?? ''
  const [address, setAddress] = useState(saved)
  const [isWrong, setWrong] = useState(false)
  const [isSaving, setSaving] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    const githubRepository = readGithubRepository(address)
    if (address.trim() && !githubRepository) {
      setWrong(true)
      return
    }
    setSaving(true)
    if (await update({ githubRepository })) {
      setAddress(githubRepository ?? '')
      toast.success('Saved')
    }
    setSaving(false)
  }

  return (
    <form onSubmit={save} className="flex flex-wrap gap-2">
      <input
        aria-label="GitHub repository"
        aria-invalid={isWrong}
        aria-describedby={isWrong ? 'github-error' : undefined}
        placeholder="acme/website"
        maxLength={200}
        autoCapitalize="none"
        spellCheck={false}
        value={address}
        onChange={(event) => {
          setAddress(event.target.value)
          setWrong(false)
        }}
        className="focus-visible:border-cobalt bg-fog h-[52px] min-w-0 flex-[1_1_240px] rounded-[18px] border-2 border-transparent px-[18px] text-base outline-none"
      />
      <Button type="submit" tone="ink" size="lg" disabled={isSaving || address.trim() === saved}>
        {isSaving ? 'Saving' : 'Save'}
      </Button>
      {isWrong && (
        <p id="github-error" role="alert" className="text-danger ml-1.5 w-full text-[15px]">
          That doesn’t look like a repository. Try acme/website.
        </p>
      )}
    </form>
  )
}
