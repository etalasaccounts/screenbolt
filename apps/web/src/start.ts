import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'

import { readSession } from '#/features/accounts/auth.ts'
import { isPublicPath } from '#/features/accounts/public-paths.ts'
import { contentSecurityPolicy } from '#/shared/http/content-security-policy.ts'

/** Sends visitors without a session from a protected page to /login. Endpoints check the session themselves. */
const pageLogin = createMiddleware().server(async ({ next, request, handlerType }) => {
  const url = new URL(request.url)
  const isFile = url.pathname.includes('.')
  if (handlerType === 'serverFn' || isFile || url.pathname.startsWith('/api')) return next()

  const { session, cookies } = await readSession()
  if (!session?.user && !isPublicPath(url.pathname)) {
    const location = `/login?${new URLSearchParams({ callbackUrl: url.pathname + url.search })}`
    return new Response(null, { status: 307, headers: { location } })
  }

  const result = await next()
  for (const cookie of cookies) result.response.headers.append('set-cookie', cookie)
  return result
})

/**
 * Reports what a Content-Security-Policy would block, and blocks nothing yet.
 * See docs/decisions/0006-content-security-policy.md.
 */
const securityPolicy = createMiddleware().server(async ({ next }) => {
  // The build renders the public pages once, so they cannot carry a nonce per visit.
  const isBuild = process.env.TSS_PRERENDERING === 'true'
  const nonce = isBuild ? '' : btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
  const result = await next({ context: { nonce } })
  if (nonce && result.response.headers.get('content-type')?.startsWith('text/html')) {
    result.response.headers.set('content-security-policy-report-only', contentSecurityPolicy(nonce))
  }
  return result
})

const csrf = createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === 'serverFn' })

export const startInstance = createStart(() => ({ requestMiddleware: [csrf, securityPolicy, pageLogin] }))
