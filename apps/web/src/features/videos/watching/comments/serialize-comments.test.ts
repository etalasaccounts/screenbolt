import { expect, it } from 'vitest'

import { serializeComments } from './serialize-comments.ts'

const user = { id: 'user-1', name: 'Dana', email: 'dana@example.test', avatarUrl: null }
const comment = { id: 'c-1', content: 'Nice', createdAt: new Date(0), user }

it('never sends the email address or the id of a person to the browser', () => {
  const sent = JSON.stringify(serializeComments([{ ...comment, replies: [{ ...comment, id: 'c-2' }] }], undefined))
  expect(sent).toContain('Dana')
  expect(sent).not.toContain('dana@example.test')
  expect(sent).not.toContain('user-1')
})

it('marks the comments of the viewer', () => {
  const [own] = serializeComments([{ ...comment, replies: [] }], 'user-1')
  const [other] = serializeComments([{ ...comment, replies: [] }], 'user-2')
  expect([own?.isOwn, other?.isOwn]).toEqual([true, false])
})
