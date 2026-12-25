import { expect, it } from 'vitest'

import { readGithubRepository } from './github-repository.ts'

it.each([
  ['acme/website', 'acme/website'],
  [' https://github.com/acme/my.site ', 'acme/my.site'],
  ['github.com/acme/website/issues?q=1', 'acme/website'],
  ['https://github.com/acme/website.git', 'acme/website'],
  ['https://evil.example/acme/website', null],
  ['acme', null],
  ['acme/..', null],
  ['', null],
])('reads %j', (input, repository) => {
  expect(readGithubRepository(input)).toBe(repository)
})
