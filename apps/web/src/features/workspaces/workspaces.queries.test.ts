import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'

import { ensureActiveWorkspace } from '#/shared/db/active-workspace.queries.server.ts'
import { db } from '#/shared/db/client.ts'
import { videos, workspaceInvites } from '#/shared/db/schema.ts'
import { upsertSubscription } from '#/shared/db/subscriptions.queries.server.ts'
import { addMember, addUser, addVideo, addWorkspace, emptyDatabase } from '#/shared/db/test-records.ts'
import { findUserById } from '#/shared/db/users.queries.server.ts'
import {
  createInvite,
  findActiveInvite,
  getInviteByToken,
  getInvitePreview,
} from './workspace-invites.queries.server.ts'
import {
  getSeatsOfWorkspace,
  getWorkspaceMemberRole,
  isWorkspaceMember,
  listWorkspaceMembers,
  removeWorkspaceMember,
  takeSeat,
} from './workspace-members.queries.server.ts'
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspace,
  getWorkspacesForUser,
  renameWorkspace,
  setActiveWorkspace,
} from './workspaces.queries.server.ts'

beforeEach(emptyDatabase)

describe('workspaces', () => {
  it('makes the creator the owner', async () => {
    const user = await addUser()
    const workspace = await createWorkspace(user.id, '  ')
    expect(workspace.name).toBe('Untitled workspace')
    expect(await getWorkspaceMemberRole(workspace.id, user.id)).toBe('owner')
  })

  it('lists only the workspaces of a member, with the number of videos and members', async () => {
    const user = await addUser()
    const other = await addUser()
    const own = await addWorkspace(user.id)
    await addWorkspace(other.id)
    await addVideo(user.id, own.id)
    await addVideo(user.id, own.id)

    const list = await getWorkspacesForUser(user.id)
    expect(list).toEqual([{ id: own.id, name: 'Team', videoCount: 2, memberCount: 1 }])
    expect(await getWorkspacesForUser('nobody')).toEqual([])
  })

  it('activates a workspace only for its members', async () => {
    const owner = await addUser()
    const outsider = await addUser()
    const workspace = await addWorkspace(owner.id)
    expect(await setActiveWorkspace(outsider.id, workspace.id)).toBeNull()
    expect((await findUserById(outsider.id))?.activeWorkspaceId).toBeNull()
    expect(await setActiveWorkspace(owner.id, workspace.id)).toEqual({ id: workspace.id })
    expect((await findUserById(owner.id))?.activeWorkspaceId).toBe(workspace.id)
  })

  it('deletes a workspace with its videos, and opens another one for the people who had it open', async () => {
    const user = await addUser()
    const workspace = await addWorkspace(user.id)
    await addVideo(user.id, workspace.id)
    await setActiveWorkspace(user.id, workspace.id)

    await deleteWorkspace(workspace.id)
    expect(await getWorkspace(workspace.id)).toBeNull()
    expect(await db.select().from(videos)).toEqual([])
    const next = await ensureActiveWorkspace(user.id)
    expect(next).not.toBe(workspace.id)
    expect(await getWorkspace(next ?? '')).not.toBeNull()
  })

  it('shows who invites into which workspace until the link stops working', async () => {
    const user = await addUser()
    const workspace = await addWorkspace(user.id)
    const { token } = await createInvite(workspace.id, user.id)
    expect(await getInvitePreview(token)).toMatchObject({ workspaceId: workspace.id, workspaceName: 'Team' })

    await db
      .update(workspaceInvites)
      .set({ expiresAt: new Date(0) })
      .where(eq(workspaceInvites.token, token))
    expect(await getInvitePreview(token)).toBeNull()
  })

  it('renames a workspace that exists', async () => {
    const workspace = await addWorkspace((await addUser()).id)
    expect(await renameWorkspace(workspace.id, 'Design')).toMatchObject({ name: 'Design' })
    expect(await getWorkspace(workspace.id)).toMatchObject({ name: 'Design', videoCount: 0, memberCount: 1 })
    expect(await renameWorkspace('unknown', 'Design')).toBeNull()
    expect(await getWorkspace('unknown')).toBeNull()
  })
})

describe('workspace members', () => {
  it('keeps the role of someone who joins again', async () => {
    const owner = await addUser()
    const workspace = await addWorkspace(owner.id)
    await upsertSubscription({ userId: owner.id, plan: 'business', status: 'active' })
    expect(await takeSeat(workspace.id, owner.id)).toBe(true)
    expect(await getWorkspaceMemberRole(workspace.id, owner.id)).toBe('owner')
    expect(await listWorkspaceMembers(workspace.id)).toHaveLength(1)
  })

  it('removes a member from one workspace only', async () => {
    const owner = await addUser()
    const member = await addUser()
    const [first, second] = [await addWorkspace(owner.id), await addWorkspace(owner.id)]
    await addMember(first.id, member.id)
    await addMember(second.id, member.id)
    await removeWorkspaceMember(first.id, member.id)

    expect(await isWorkspaceMember(first.id, member.id)).toBe(false)
    expect(await getWorkspaceMemberRole(first.id, member.id)).toBeNull()
    expect(await isWorkspaceMember(second.id, member.id)).toBe(true)
    expect(await isWorkspaceMember(first.id, owner.id)).toBe(true)
  })
})

describe('seats', () => {
  async function addTeam(plan: 'pro' | 'business', seats: number) {
    const owner = await addUser()
    const workspace = await addWorkspace(owner.id)
    await upsertSubscription({ userId: owner.id, plan, status: 'active', seats })
    return { owner, workspace }
  }

  it('lets people in until every seat is taken', async () => {
    const { workspace } = await addTeam('business', 2)
    const [first, second] = [await addUser(), await addUser()]
    expect(await takeSeat(workspace.id, first.id)).toBe(true)
    expect(await takeSeat(workspace.id, second.id)).toBe(false)
    await removeWorkspaceMember(workspace.id, first.id)
    expect(await takeSeat(workspace.id, second.id)).toBe(true)
  })

  it('gives the last seat to one person when two join together', async () => {
    const { workspace } = await addTeam('business', 2)
    const people = [await addUser(), await addUser()]
    const joined = await Promise.all(people.map((person) => takeSeat(workspace.id, person.id)))
    expect(joined.filter(Boolean)).toHaveLength(1)
  })

  it('counts someone in two workspaces of the owner once', async () => {
    const { owner, workspace } = await addTeam('business', 2)
    const second = await addWorkspace(owner.id)
    const member = await addUser()
    await takeSeat(workspace.id, member.id)
    expect(await takeSeat(second.id, member.id)).toBe(true)
    expect(await getSeatsOfWorkspace(second.id)).toEqual({ hasBusiness: true, seats: 2, people: 2 })
  })

  it('lets nobody new in without Business, and keeps the people who are there', async () => {
    const { workspace } = await addTeam('pro', 1)
    const member = await addUser()
    await addMember(workspace.id, member.id)
    expect(await takeSeat(workspace.id, (await addUser()).id)).toBe(false)
    expect(await isWorkspaceMember(workspace.id, member.id)).toBe(true)
  })
})

describe('workspace invites', () => {
  it('finds an invite by its token', async () => {
    const owner = await addUser()
    const workspace = await addWorkspace(owner.id)
    const invite = await createInvite(workspace.id, owner.id)
    expect(invite.token).toMatch(/^[\w-]{32}$/)
    expect(invite.expiresAt.getTime()).toBeGreaterThan(Date.now())
    expect((await getInviteByToken(invite.token))?.id).toBe(invite.id)
    expect(await getInviteByToken('unknown')).toBeNull()
  })

  it('does not offer an invite that expired, was revoked or is for another workspace', async () => {
    const owner = await addUser()
    const [workspace, other] = [await addWorkspace(owner.id), await addWorkspace(owner.id)]
    const invite = await createInvite(workspace.id, owner.id)
    const change = (values: Partial<typeof workspaceInvites.$inferInsert>) =>
      db.update(workspaceInvites).set(values).where(eq(workspaceInvites.id, invite.id))

    expect((await findActiveInvite(workspace.id))?.id).toBe(invite.id)
    expect(await findActiveInvite(other.id)).toBeNull()
    await change({ status: 'revoked' })
    expect(await findActiveInvite(workspace.id)).toBeNull()
    await change({ status: 'active', expiresAt: new Date(Date.now() - 1000) })
    expect(await findActiveInvite(workspace.id)).toBeNull()
  })
})
