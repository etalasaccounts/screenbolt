import { useQueryClient } from '@tanstack/react-query'
import { Link, useRouter } from '@tanstack/react-router'
import { type FormEvent, useState } from 'react'

import { ApiClientError, apiPost } from '#/shared/http/api-fetch.ts'
import drawing from '#/shared/ui/art/website-feedback.svg'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { Message } from '#/shared/ui/message.tsx'
import type { Website } from '../../types.ts'

/** The start of Website feedback, and the way to add another website. */
export function AddWebsite() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [address, setAddress] = useState('')
  const [error, setError] = useState<{ text: string; isKnown: boolean } | null>(null)
  const [isAdding, setAdding] = useState(false)

  async function add(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setAdding(true)
    try {
      const website = await apiPost<Website>('/api/websites', { address })
      await queryClient.invalidateQueries({ queryKey: ['feedback'] })
      await router.navigate({ to: '/d/feedback/websites/$id', params: { id: website.id } })
    } catch (failure) {
      const status = failure instanceof ApiClientError ? failure.status : 0
      // The server explains what is wrong with the address.
      const text =
        failure instanceof ApiClientError && [400, 409].includes(status)
          ? failure.message
          : 'That didn’t save. Try once more.'
      setError({ text, isKnown: status === 409 })
      setAdding(false)
    }
  }

  return (
    <Message
      art={drawing}
      title={
        <>
          Get feedback <em>on the website</em>
        </>
      }
      text="Clients click the page and type. It lands here, with a screenshot."
    >
      <form onSubmit={add} noValidate className="w-[520px] max-w-full">
        <div
          className={`focus-within:border-cobalt flex gap-1.5 rounded-full border-2 p-1 pl-[22px] ${error ? 'bg-blush border-[#e5352b]' : 'bg-fog border-transparent'}`}
        >
          <input
            type="url"
            aria-label="Website address"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'address-error' : undefined}
            placeholder="staging.yoursite.com"
            autoCapitalize="none"
            autoComplete="off"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="h-[52px] w-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-[#6b7378]"
          />
          <Button type="submit" tone="cobalt" size="lg" disabled={isAdding} className="max-md:px-5">
            {isAdding ? 'Adding' : 'Add website'}
          </Button>
        </div>
        {error && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3">
            <p id="address-error" role="alert" className="text-danger text-[15px] leading-[1.45]">
              {error.text}
            </p>
            {error.isKnown && (
              <Link to="/d/feedback/websites" className={buttonStyle()}>
                Open your websites
              </Link>
            )}
          </div>
        )}
      </form>
    </Message>
  )
}
