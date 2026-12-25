import { expect, it } from 'vitest'

import { adviceFor, startLabel } from './setup-advice.ts'

const ready = { source: 'screen', camera: 'off', microphone: 'on', state: 'ready', canScreen: true } as const

it('says that nobody will hear the person before anything else', () => {
  for (const microphone of ['blocked', 'missing', 'busy'] as const) {
    const setup = { ...ready, camera: 'blocked', state: 'not-shared', microphone } as const
    expect(adviceFor(setup)).toMatchObject({ tone: 'error', text: expect.stringContaining('Nobody will hear you') })
  }
})

it('is silent when everything works, also without a microphone by choice', () => {
  expect(adviceFor(ready)).toBeNull()
  expect(adviceFor({ ...ready, microphone: 'off' })).toBeNull()
})

it('names on the button what the recording will miss', () => {
  expect(startLabel(ready)).toBe('Start recording')
  expect(startLabel({ ...ready, microphone: 'missing' })).toBe('Record without sound')
  expect(startLabel({ ...ready, camera: 'blocked' })).toBe('Record without it')
  expect(startLabel({ ...ready, camera: 'blocked', microphone: 'blocked' })).toBe('Record without them')
})
