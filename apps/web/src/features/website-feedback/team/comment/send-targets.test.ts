import { expect, it } from 'vitest'

import { makeSendAddresses } from './send-targets.ts'

const LINK = 'https://screenbolt.com/d/feedback/c1'
const comment = {
  body: 'Can we use a clearer word? & more\nThanks',
  author: 'Maya Lindqvist',
  pageUrl: 'https://harborandpine.com/trips?a=1&b=2',
  browser: 'Safari 26',
  screen: { width: 1440, height: 900 },
  website: { id: 'w1', name: 'Harbor & Pine', isRemoved: false },
}

it('fills in an issue on GitHub and Linear', () => {
  const { github, linear } = makeSendAddresses(comment, LINK)
  const issue = new URL(github('acme/website'))
  expect(issue.origin + issue.pathname).toBe('https://github.com/acme/website/issues/new')
  expect(issue.searchParams.get('title')).toBe('Can we use a clearer word? & more Thanks')
  const text = issue.searchParams.get('body')
  expect(text).toContain(`Page: ${comment.pageUrl}`)
  expect(text).toContain(LINK)
  expect(new URL(linear).searchParams.get('description')).toBe(text)
})

it('writes spaces and line breaks in an email the way email apps read them', () => {
  const { email } = makeSendAddresses(comment, LINK)
  expect(email).toMatch(/^mailto:\?subject=Harbor%20%26%20Pine%3A%20Can%20we/)
  expect(email).toContain('%0D%0A')
  expect(email).not.toContain('+')
})

it('keeps the address short enough, and the link in it', () => {
  const { github } = makeSendAddresses({ ...comment, body: '😀é'.repeat(2500) }, LINK)
  const address = github('acme/website')
  expect(address.length).toBeLessThan(8000)
  expect(new URL(address).searchParams.get('body')).toContain(LINK)
})
