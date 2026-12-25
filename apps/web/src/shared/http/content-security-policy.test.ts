import { expect, it } from 'vitest'

import { contentSecurityPolicy } from './content-security-policy.ts'

it('allows an inline script only with the nonce of the response', () => {
  const scripts = contentSecurityPolicy('abc')
    .split('; ')
    .find((rule) => rule.startsWith('script-src'))
  expect(scripts).toContain("'nonce-abc'")
  expect(scripts).not.toContain('unsafe-inline')
  expect(scripts).not.toContain('https: ')
})
