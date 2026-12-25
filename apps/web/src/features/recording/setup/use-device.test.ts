import { expect, it } from 'vitest'

import { statusOfFailure } from './use-device.ts'

it('tells a blocked device from a missing one and from one in use', () => {
  expect(statusOfFailure(new DOMException('', 'NotAllowedError'))).toBe('blocked')
  expect(statusOfFailure(new DOMException('', 'NotFoundError'))).toBe('missing')
  expect(statusOfFailure(new DOMException('', 'NotReadableError'))).toBe('busy')
  expect(statusOfFailure(new Error('?'))).toBe('busy')
})
