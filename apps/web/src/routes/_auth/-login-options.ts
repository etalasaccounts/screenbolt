import { redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { getSession } from '#/features/accounts/auth.ts'
import { safeCallbackUrl } from '#/features/accounts/callback-url.ts'

export const authSearchSchema = z.object({
  callbackUrl: z.string().optional(),
  /** Set when Google sent the visitor back without an account. */
  error: z.string().optional(),
  /** Set when the session ended while a page was open. */
  ended: z.string().optional(),
})

/** What the login and signup pages show. A visitor with a session goes straight to the app. */
export const getLoginOptions = createServerFn()
  .validator(authSearchSchema)
  .handler(async ({ data }) => {
    const callbackUrl = safeCallbackUrl(data.callbackUrl)
    const session = await getSession()
    if (session?.user) throw redirect({ href: callbackUrl })

    return {
      callbackUrl,
      googleEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    }
  })
