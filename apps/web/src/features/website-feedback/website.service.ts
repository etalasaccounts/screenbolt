import { randomBytes } from 'node:crypto'

import { ConflictError, NotFoundError, ValidationError } from '#/shared/http/errors.ts'
import type { Website, WebsiteChanges } from './types.ts'
import { isHostOf, readHost, suggestName } from './website-address.ts'
import {
  addWebsite,
  countNewComments,
  getWebsite,
  listMembers,
  listWebsites,
  listWebsitesOf,
  removeWebsite,
  updateWebsite,
} from './websites.queries.server.ts'

/** Without letters and digits that look the same, because people read it out loud. */
const CODE_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'
const CODE_LENGTH = 10

function makeCode(): string {
  // 31 letters fit 8 times in 248. Higher bytes would make the first letters more likely.
  const letters: string[] = []
  while (letters.length < CODE_LENGTH) {
    for (const byte of randomBytes(CODE_LENGTH)) {
      if (byte < 248 && letters.length < CODE_LENGTH) letters.push(CODE_LETTERS.charAt(byte % CODE_LETTERS.length))
    }
  }
  return letters.join('')
}

type WebsiteRow = NonNullable<Awaited<ReturnType<typeof getWebsite>>>

function toWebsite(website: WebsiteRow, counts = { newCount: 0, doingCount: 0, totalCount: 0 }): Website {
  const { id, code, name, host, extraHosts, audience, isHidden, githubRepository, unknownHost } = website
  return {
    id,
    code,
    name,
    host,
    extraHosts,
    audience,
    isHidden,
    githubRepository,
    unknownHost,
    lastSeenAt: website.lastSeenAt?.toISOString() ?? null,
    ...counts,
  }
}

/** The websites of a workspace. The caller has checked that the user is a member of it. */
export class WebsiteService {
  static async listWebsites(workspaceId: string): Promise<Website[]> {
    const rows = await listWebsites(workspaceId)
    return rows.map(({ website, ...counts }) => toWebsite(website, counts))
  }

  /** For the extension, which finds the website of the page that is open. */
  static async listForWorkspaces(workspaceIds: string[]) {
    const websites = await listWebsitesOf(workspaceIds)
    return websites.map(({ id, workspaceId, name, host, extraHosts }) => ({
      id,
      workspaceId,
      name,
      hosts: [host, ...extraHosts],
    }))
  }

  static countNewComments(workspaceId: string): Promise<number> {
    return countNewComments(workspaceId)
  }

  static async listMembers(workspaceId: string) {
    const members = await listMembers(workspaceId)
    return members.map(({ id, name, email, image, avatarUrl }) => ({
      id,
      name: name ?? email ?? 'Someone',
      image: avatarUrl ?? image,
    }))
  }

  static async addWebsite(workspaceId: string, address: string): Promise<Website> {
    const host = readHost(address)
    if (!host) throw new ValidationError('That doesn’t look like an address. Try harborandpine.com.')

    const website = await addWebsite({ workspaceId, code: makeCode(), name: suggestName(host), host })
    if (!website) throw new ConflictError('This workspace already has this one.')
    return toWebsite(website)
  }

  static async updateWebsite(workspaceId: string, id: string, changes: WebsiteChanges): Promise<Website> {
    const website = await getWebsite(workspaceId, id)
    if (!website) throw new NotFoundError('Website not found')

    const { name, audience, isHidden, githubRepository, unknownHost } = changes
    const isNewHost = website.unknownHost && !isHostOf(website, website.unknownHost)
    const updated = await updateWebsite(workspaceId, id, {
      ...(name !== undefined && { name }),
      ...(audience !== undefined && { audience }),
      ...(isHidden !== undefined && { isHidden }),
      ...(githubRepository !== undefined && { githubRepository }),
      ...(unknownHost !== undefined && { unknownHost: null }),
      ...(unknownHost === 'add' && isNewHost && { extraHosts: [...website.extraHosts, website.unknownHost ?? ''] }),
    })
    if (!updated) throw new NotFoundError('Website not found')
    return toWebsite(updated)
  }

  static async removeWebsite(workspaceId: string, id: string): Promise<void> {
    if (!(await removeWebsite(workspaceId, id))) throw new NotFoundError('Website not found')
  }
}
