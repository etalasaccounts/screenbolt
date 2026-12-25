import { createFileRoute } from '@tanstack/react-router'
import { setCookie } from '@tanstack/react-start/server'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { CloudOAuthService } from '#/features/cloud-storage/cloud-oauth.service.ts'
import { generateOAuthState } from '#/features/cloud-storage/oauth-state.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'
import { redirectTo } from '#/shared/http/redirect.ts'

export const Route = createFileRoute('/api/auth/google/')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return redirectTo(new URL('/login', request.url))

          if (!CloudOAuthService.isGoogleDriveConfigured()) {
            return redirectTo(new URL('/d/settings?error=drive-not-configured', request.url))
          }

          const state = generateOAuthState()
          const origin = new URL(request.url).origin
          const redirectUri = `${origin}/api/auth/google/callback`

          const authUrl = CloudOAuthService.getGoogleAuthUrl(redirectUri, state)

          setCookie('drive_oauth_state', state, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 10 * 60,
            path: '/',
          })
          return redirectTo(authUrl)
        } catch (error) {
          console.error('GET /api/auth/google error:', error)
          return redirectTo(new URL('/d/settings?error=drive-oauth', new URL(request.url).origin))
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
