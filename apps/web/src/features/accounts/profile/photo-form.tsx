import { useQueryClient } from '@tanstack/react-query'
import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { apiFetch, apiPatch } from '#/shared/http/api-fetch.ts'
import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button } from '#/shared/ui/button.tsx'
import { cropPhoto } from './crop-photo.ts'

export function PhotoForm({ name, image }: { name: string; image: string | null }) {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [picked, setPicked] = useState<{ blob: Blob; url: string } | null>(null)
  const [isSaving, setSaving] = useState(false)

  useEffect(() => {
    if (!picked) return
    return () => URL.revokeObjectURL(picked.url)
  }, [picked])

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const blob = await cropPhoto(file)
      setPicked({ blob, url: URL.createObjectURL(blob) })
    } catch {
      toast.error('We can’t open that photo')
    }
  }

  async function save(photo: Blob) {
    setSaving(true)
    try {
      const form = new FormData()
      form.append('thumbnail', new File([photo], 'photo.jpg', { type: photo.type }))
      const { url } = await apiFetch<{ url: string }>('/api/upload-thumbnail', { method: 'POST', body: form })
      await apiPatch('/api/user/profile', { avatarUrl: url })
      await queryClient.invalidateQueries()
      setPicked(null)
      toast.success('New photo saved')
    } catch {
      toast.error('Couldn’t save that photo')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mb-[22px] flex flex-wrap items-center gap-[18px]">
      <input ref={inputRef} type="file" accept="image/*" aria-label="Photo" className="hidden" onChange={pick} />
      <Avatar name={name} image={picked?.url ?? image} className="size-[84px] text-3xl" />
      {picked ? (
        <>
          <p className="text-[17px] leading-[1.35]">
            Looks good?
            <span className="text-ash block text-[15px]">Your team and clients see it next to your name.</span>
          </p>
          <div className="flex gap-2">
            <Button tone="cobalt" disabled={isSaving} onClick={() => void save(picked.blob)}>
              Use this photo
            </Button>
            <Button disabled={isSaving} onClick={() => inputRef.current?.click()}>
              Pick another
            </Button>
          </div>
        </>
      ) : (
        <Button onClick={() => inputRef.current?.click()}>Change photo</Button>
      )}
    </div>
  )
}
