import { describe, expect, it } from 'vitest'

import { isHostOf, readHost, readPageUrl, suggestName } from './website-address.ts'

describe('readHost', () => {
  it.each([
    ['harborandpine.com', 'harborandpine.com'],
    [' https://Staging.HarborAndPine.com/trips?x=1 ', 'staging.harborandpine.com'],
    ['http://example.co.uk:8080', 'example.co.uk'],
  ])('reads %s', (input, host) => expect(readHost(input)).toBe(host))

  it.each(['', 'harbor and pine', 'harbor', 'localhost:3000', '127.0.0.1', '[::1]', 'ftp://a.com', 'me@a.com'])(
    'refuses "%s"',
    (input) => expect(readHost(input)).toBeNull(),
  )
})

const website = { host: 'staging.harbor.com', extraHosts: ['harbor.com'] }

it('knows the addresses of a website, with and without www', () => {
  expect(isHostOf(website, 'staging.harbor.com')).toBe(true)
  expect(isHostOf(website, 'www.harbor.com')).toBe(true)
  expect(isHostOf(website, 'evil-harbor.com')).toBe(false)
  expect(isHostOf(website, 'harbor.com.evil.com')).toBe(false)
})

it('suggests a name', () => {
  expect(suggestName('staging.harbor-pine.com')).toBe('Harbor Pine')
  expect(suggestName('www.lumen.co.uk')).toBe('Lumen')
})

it('accepts only pages of the website', () => {
  expect(readPageUrl(website, 'https://harbor.com/trips?id=2&feedback=on')).toBe('https://harbor.com/trips?id=2')
  expect(readPageUrl(website, 'https://evil.com/')).toBeNull()
  expect(readPageUrl(website, 'javascript:alert(1)')).toBeNull()
})
