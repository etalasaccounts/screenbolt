import { expect, test } from 'vitest'

import { passwordProblem } from './password.ts'

test('says how many characters are missing', () => {
  expect(passwordProblem('')).toBe('Pick a password.')
  expect(passwordProblem('12345')).toBe('Three more characters, please.')
  expect(passwordProblem('1234567')).toBe('One more character, please.')
  expect(passwordProblem('12345678')).toBeNull()
})
