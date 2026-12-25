import { describe, expect, it } from 'vitest'

import { isPublicPath } from './public-paths.ts'

describe('isPublicPath', () => {
  it.each([
    '/',
    '/login',
    '/privacy/',
    '/blogs',
    '/blogs/free-loom-alternative',
    '/watch/1',
    '/embed/1',
    '/invite/token',
  ])('opens %s without an account', (path) => expect(isPublicPath(path)).toBe(true))

  it.each([
    '/home',
    '/home/',
    '/d',
    '/d/settings/billing',
    '/account',
    '/connect',
    '/record/editor-frame',
    '/loginx',
    '/watch',
  ])('protects %s', (path) => expect(isPublicPath(path)).toBe(false))
})
