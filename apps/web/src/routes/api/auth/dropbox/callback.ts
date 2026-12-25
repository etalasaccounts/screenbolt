import { createFileRoute } from '@tanstack/react-router'
import { getCookie } from '@tanstack/react-start/server'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { CloudOAuthService } from '#/features/cloud-storage/cloud-oauth.service.ts'
import { validateOAuthState } from '#/features/cloud-storage/oauth-state.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'
import { redirectTo } from '#/shared/http/redirect.ts'

export const Route = createFileRoute('/api/auth/dropbox/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin

        try {
          const user = await getCurrentUser()
          if (!user) return redirectTo(new URL('/login', request.url))

          const { searchParams } = new URL(request.url)
          const code = searchParams.get('code')
          const state = searchParams.get('state')
          const storedState = getCookie('dropbox_oauth_state') ?? null

          if (!code || !validateOAuthState(state, storedState)) {
            return redirectTo(new URL('/d/settings?error=dropbox-oauth', request.url))
          }

          const redirectUri = `${origin}/api/auth/dropbox/callback`

          await CloudOAuthService.connectDropbox(user.id, code, redirectUri)

          return redirectTo(new URL('/d/settings?connected=dropbox', request.url))
        } catch (error) {
          console.error('Dropbox callback error:', error)
          return redirectTo(new URL('/d/settings?error=dropbox-oauth', request.url))
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
