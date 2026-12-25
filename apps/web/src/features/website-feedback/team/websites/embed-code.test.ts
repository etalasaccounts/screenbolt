import { expect, it } from 'vitest'

import { makeClientLink, makeEmbedCode, makeInstructions } from './embed-code.ts'

const ORIGIN = 'https://screenbolt.com'

it('writes the line of code and the link for the client', () => {
  expect(makeEmbedCode(ORIGIN, 'hp4f9k2abc')).toBe(
    '<script async src="https://screenbolt.com/feedback.js" data-site="hp4f9k2abc"></script>',
  )
  expect(makeClientLink('harborandpine.com')).toBe('https://harborandpine.com/?feedback=on')
})

it('tells a developer what to paste and what to allow', () => {
  const text = makeInstructions(ORIGIN, { code: 'hp4f9k2abc', host: 'harborandpine.com' })
  expect(text).toContain(makeEmbedCode(ORIGIN, 'hp4f9k2abc'))
  expect(text).toContain('connect-src https://screenbolt.com')
})
