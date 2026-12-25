/**
 * Tests for WorkspaceService.
 *
 * Tests verify workspace listing, creation, switching, fetching, and the
 * invite-link flow, with proper data transformation and validation.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '#/shared/http/errors.ts'
import { WorkspaceService } from './workspace.service.ts'

vi.mock('./workspaces.queries.server.ts', () => ({
  getWorkspacesForUser: vi.fn(),
  createWorkspace: vi.fn(),
  setActiveWorkspace: vi.fn(),
  getWorkspace: vi.fn(),
  renameWorkspace: vi.fn(),
  deleteWorkspace: vi.fn(),
}))

vi.mock('./workspace-members.queries.server.ts', () => ({
  isWorkspaceMember: vi.fn(),
  getSeatsOfWorkspace: vi.fn(),
  takeSeat: vi.fn(),
  getWorkspaceMemberRole: vi.fn(),
  listWorkspaceMembers: vi.fn(),
  removeWorkspaceMember: vi.fn(),
}))

vi.mock('./workspace-invites.queries.server.ts', () => ({
  findActiveInvite: vi.fn(),
  createInvite: vi.fn(),
  getInviteByToken: vi.fn(),
  getInvitePreview: vi.fn(),
}))

import { createInvite, findActiveInvite, getInviteByToken } from './workspace-invites.queries.server.ts'
import {
  getSeatsOfWorkspace,
  getWorkspaceMemberRole,
  isWorkspaceMember,
  listWorkspaceMembers,
  removeWorkspaceMember,
  takeSeat,
} from './workspace-members.queries.server.ts'
import { createWorkspace, deleteWorkspace, renameWorkspace, setActiveWorkspace } from './workspaces.queries.server.ts'

const mockCreateWorkspace = vi.mocked(createWorkspace)
const mockSetActiveWorkspace = vi.mocked(setActiveWorkspace)
const mockRenameWorkspace = vi.mocked(renameWorkspace)
const mockIsWorkspaceMember = vi.mocked(isWorkspaceMember)
const mockTakeSeat = vi.mocked(takeSeat)
const mockGetWorkspaceMemberRole = vi.mocked(getWorkspaceMemberRole)
const mockListWorkspaceMembers = vi.mocked(listWorkspaceMembers)
const mockRemoveWorkspaceMember = vi.mocked(removeWorkspaceMember)
const mockFindActiveInvite = vi.mocked(findActiveInvite)
const mockCreateInvite = vi.mocked(createInvite)
const mockGetInviteByToken = vi.mocked(getInviteByToken)

describe('WorkspaceService', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  describe('createWorkspace', () => {
    it('creates workspace with name and a member count of one', async () => {
      mockCreateWorkspace.mockResolvedValueOnce({
        id: 'ws-1',
        name: 'New Workspace',
      } as any)

      const result = await WorkspaceService.createWorkspace('user-1', 'New Workspace')

      expect(result).toEqual({
        id: 'ws-1',
        name: 'New Workspace',
        videoCount: 0,
        memberCount: 1,
      })
      expect(mockCreateWorkspace).toHaveBeenCalledWith('user-1', 'New Workspace')
    })

    it('throws ValidationError if name is empty', async () => {
      await expect(WorkspaceService.createWorkspace('user-1', '')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError if name is only whitespace', async () => {
      await expect(WorkspaceService.createWorkspace('user-1', '   ')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError if name is not provided', async () => {
      await expect(WorkspaceService.createWorkspace('user-1', '')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })
  })

  describe('switchWorkspace', () => {
    it('switches active workspace', async () => {
      mockSetActiveWorkspace.mockResolvedValueOnce({ id: 'ws-2' } as any)

      const result = await WorkspaceService.switchWorkspace('user-1', 'ws-2')

      expect(result).toEqual({ id: 'ws-2' })
      expect(mockSetActiveWorkspace).toHaveBeenCalledWith('user-1', 'ws-2')
    })

    it('throws ValidationError if workspaceId is empty', async () => {
      await expect(WorkspaceService.switchWorkspace('user-1', '')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws NotFoundError if workspace not found or does not belong to user', async () => {
      mockSetActiveWorkspace.mockResolvedValueOnce(null)

      await expect(WorkspaceService.switchWorkspace('user-1', 'ws-999')).rejects.toThrow(NotFoundError)
      expect.assertions(1)
    })

    it('includes proper error message for not found', async () => {
      mockSetActiveWorkspace.mockResolvedValueOnce(null)

      try {
        await WorkspaceService.switchWorkspace('user-1', 'ws-999')
      } catch (error) {
        expect(error).toBeInstanceOf(NotFoundError)
        expect((error as NotFoundError).message).toBe('Workspace not found or does not belong to you')
      }
    })
  })

  describe('createInvite', () => {
    const seats = { hasBusiness: true, seats: 3, people: 2 }
    beforeEach(() => {
      vi.mocked(getSeatsOfWorkspace).mockResolvedValue(seats)
    })

    it.each([
      ['every seat is taken', { ...seats, people: 3 }],
      ['the owner is not on Business', { hasBusiness: false, seats: 1, people: 1 }],
    ])('makes no invite when %s', async (_, taken) => {
      mockIsWorkspaceMember.mockResolvedValueOnce(true)
      vi.mocked(getSeatsOfWorkspace).mockResolvedValue(taken)
      await expect(WorkspaceService.createInvite('user-1', 'ws-1')).rejects.toThrow(ForbiddenError)
      expect(mockCreateInvite).not.toHaveBeenCalled()
    })

    it('reuses an existing active invite for the workspace', async () => {
      mockIsWorkspaceMember.mockResolvedValueOnce(true)
      mockFindActiveInvite.mockResolvedValueOnce({
        token: 'existing-token',
        expiresAt: new Date('2026-01-01T00:00:00.000Z'),
      } as any)

      const result = await WorkspaceService.createInvite('user-1', 'ws-1')

      expect(result).toEqual({ token: 'existing-token', expiresAt: '2026-01-01T00:00:00.000Z' })
      expect(mockCreateInvite).not.toHaveBeenCalled()
    })

    it('creates a new invite when none is active', async () => {
      mockIsWorkspaceMember.mockResolvedValueOnce(true)
      mockFindActiveInvite.mockResolvedValueOnce(null)
      mockCreateInvite.mockResolvedValueOnce({
        token: 'new-token',
        expiresAt: new Date('2026-02-01T00:00:00.000Z'),
      } as any)

      const result = await WorkspaceService.createInvite('user-1', 'ws-1')

      expect(result).toEqual({ token: 'new-token', expiresAt: '2026-02-01T00:00:00.000Z' })
      expect(mockCreateInvite).toHaveBeenCalledWith('ws-1', 'user-1')
    })

    it('throws ForbiddenError if the user is not a member of the workspace', async () => {
      mockIsWorkspaceMember.mockResolvedValueOnce(false)

      await expect(WorkspaceService.createInvite('user-1', 'ws-1')).rejects.toThrow(ForbiddenError)
      expect.assertions(1)
    })
  })

  describe('acceptInvite', () => {
    it('adds the user as a member and switches their active workspace', async () => {
      mockGetInviteByToken.mockResolvedValueOnce({
        token: 'tok',
        workspaceId: 'ws-1',
        status: 'active',
        expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      } as any)
      mockIsWorkspaceMember.mockResolvedValueOnce(false)
      mockTakeSeat.mockResolvedValueOnce(true)
      mockSetActiveWorkspace.mockResolvedValueOnce({ id: 'ws-1' } as any)

      const result = await WorkspaceService.acceptInvite('tok', 'user-2')

      expect(result).toEqual({ workspaceId: 'ws-1' })
      expect(mockTakeSeat).toHaveBeenCalledWith('ws-1', 'user-2')
      expect(mockSetActiveWorkspace).toHaveBeenCalledWith('user-2', 'ws-1')
    })

    it('refuses someone new when there is no free seat', async () => {
      mockGetInviteByToken.mockResolvedValueOnce({
        token: 'tok',
        workspaceId: 'ws-1',
        status: 'active',
        expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      } as any)
      mockIsWorkspaceMember.mockResolvedValueOnce(false)
      mockTakeSeat.mockResolvedValueOnce(false)

      await expect(WorkspaceService.acceptInvite('tok', 'user-2')).rejects.toThrow(ConflictError)
      expect(mockSetActiveWorkspace).not.toHaveBeenCalled()
    })

    it('does not re-add membership if the user is already a member', async () => {
      mockGetInviteByToken.mockResolvedValueOnce({
        token: 'tok',
        workspaceId: 'ws-1',
        status: 'active',
        expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      } as any)
      mockIsWorkspaceMember.mockResolvedValueOnce(true)
      mockSetActiveWorkspace.mockResolvedValueOnce({ id: 'ws-1' } as any)

      await WorkspaceService.acceptInvite('tok', 'user-1')

      expect(mockTakeSeat).not.toHaveBeenCalled()
    })

    it('throws ValidationError when the token does not match any invite', async () => {
      mockGetInviteByToken.mockResolvedValueOnce(null)

      await expect(WorkspaceService.acceptInvite('missing', 'user-2')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError when the invite has expired', async () => {
      mockGetInviteByToken.mockResolvedValueOnce({
        token: 'tok',
        workspaceId: 'ws-1',
        status: 'active',
        expiresAt: new Date(Date.now() - 1000),
      } as any)

      await expect(WorkspaceService.acceptInvite('tok', 'user-2')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError when the invite has been revoked', async () => {
      mockGetInviteByToken.mockResolvedValueOnce({
        token: 'tok',
        workspaceId: 'ws-1',
        status: 'revoked',
        expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      } as any)

      await expect(WorkspaceService.acceptInvite('tok', 'user-2')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })
  })

  describe('renameWorkspace', () => {
    it('renames workspace and returns id and name', async () => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce('owner')
      mockRenameWorkspace.mockResolvedValueOnce({
        id: 'ws-1',
        name: 'New Name',
        userId: 'user-1',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any)

      const result = await WorkspaceService.renameWorkspace('user-1', 'ws-1', 'New Name')

      expect(result).toEqual({
        id: 'ws-1',
        name: 'New Name',
      })
      expect(mockRenameWorkspace).toHaveBeenCalledWith('ws-1', 'New Name')
    })

    it('throws ForbiddenError if user is not an owner', async () => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce('member')

      await expect(WorkspaceService.renameWorkspace('user-1', 'ws-1', 'New Name')).rejects.toThrow(ForbiddenError)
      expect.assertions(1)
    })

    it('throws ValidationError if name is empty', async () => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce('owner')

      await expect(WorkspaceService.renameWorkspace('user-1', 'ws-1', '')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError if name is only whitespace', async () => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce('owner')

      await expect(WorkspaceService.renameWorkspace('user-1', 'ws-1', '   ')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws NotFoundError if workspace not found', async () => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce('owner')
      mockRenameWorkspace.mockResolvedValueOnce(null as any)

      await expect(WorkspaceService.renameWorkspace('user-1', 'ws-1', 'New Name')).rejects.toThrow(NotFoundError)
      expect.assertions(1)
    })
  })

  describe('listMembers', () => {
    it('returns mapped member data with correct sort order', async () => {
      const members = [
        {
          userId: 'user-2',
          name: 'Bob Member',
          email: 'bob@example.com',
          image: null,
          role: 'member' as const,
          createdAt: new Date('2026-08-20T10:00:00.000Z'),
        },
        {
          userId: 'user-1',
          name: 'Alice Owner',
          email: 'alice@example.com',
          image: 'https://example.com/alice.jpg',
          role: 'owner' as const,
          createdAt: new Date('2026-08-15T10:00:00.000Z'),
        },
        {
          userId: 'user-3',
          name: 'Charlie Member',
          email: 'charlie@example.com',
          image: null,
          role: 'member' as const,
          createdAt: new Date('2026-08-10T10:00:00.000Z'),
        },
      ]
      mockGetWorkspaceMemberRole.mockImplementation(async () => 'owner')
      mockListWorkspaceMembers.mockImplementation(async () => members)

      const result = await WorkspaceService.listMembers('user-1', 'ws-1')

      expect(result.members).toHaveLength(3)
      expect(result.viewerRole).toBe('owner')
      expect(result.room).toBe('needs-business')
      // Owner first
      expect(result.members[0]).toEqual({
        userId: 'user-1',
        name: 'Alice Owner',
        email: 'alice@example.com',
        image: 'https://example.com/alice.jpg',
        role: 'owner',
        joinedAt: '2026-08-15T10:00:00.000Z',
      })
      // Then members sorted by joinedAt ascending
      expect(result.members[1]).toEqual({
        userId: 'user-3',
        name: 'Charlie Member',
        email: 'charlie@example.com',
        image: null,
        role: 'member',
        joinedAt: '2026-08-10T10:00:00.000Z',
      })
      expect(result.members[2]).toEqual({
        userId: 'user-2',
        name: 'Bob Member',
        email: 'bob@example.com',
        image: null,
        role: 'member',
        joinedAt: '2026-08-20T10:00:00.000Z',
      })
    })

    it('throws ForbiddenError when user is not a member', async () => {
      mockGetWorkspaceMemberRole.mockImplementation(async () => null)

      await expect(WorkspaceService.listMembers('user-1', 'ws-1')).rejects.toThrow(ForbiddenError)
      expect.assertions(1)
    })
  })

  describe('removeMember', () => {
    it('removes a member when acting user is an owner', async () => {
      mockGetWorkspaceMemberRole.mockImplementation(async (_, userId) => {
        if (userId === 'user-1') return 'owner'
        return 'member'
      })

      await WorkspaceService.removeMember('user-1', 'ws-1', 'user-2')

      expect(mockRemoveWorkspaceMember).toHaveBeenCalledWith('ws-1', 'user-2')
    })

    it('throws ForbiddenError when acting user is not an owner', async () => {
      mockGetWorkspaceMemberRole.mockImplementation(async () => 'member')

      await expect(WorkspaceService.removeMember('user-1', 'ws-1', 'user-2')).rejects.toThrow(ForbiddenError)
      expect.assertions(1)
    })

    it('throws NotFoundError when target user is not a member', async () => {
      mockGetWorkspaceMemberRole.mockImplementation(async (_, userId) => {
        if (userId === 'user-1') return 'owner'
        return null
      })

      await expect(WorkspaceService.removeMember('user-1', 'ws-1', 'user-2')).rejects.toThrow(NotFoundError)
      expect.assertions(1)
    })

    it('throws ValidationError when target is an owner', async () => {
      mockGetWorkspaceMemberRole.mockImplementation(async () => 'owner')

      await expect(WorkspaceService.removeMember('user-1', 'ws-1', 'user-2')).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError with specific message when acting user targets themselves', async () => {
      mockGetWorkspaceMemberRole.mockImplementation(async (_, userId) => {
        if (userId === 'user-1') return 'owner'
        return 'member'
      })

      try {
        await WorkspaceService.removeMember('user-1', 'ws-1', 'user-1')
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError)
        expect((error as ValidationError).message).toBe('You cannot remove yourself')
      }
      expect.assertions(2)
    })
  })

  describe('leaveWorkspace', () => {
    it('lets a member leave', async () => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce('member')
      await WorkspaceService.leaveWorkspace('user-1', 'ws-1')
      expect(mockRemoveWorkspaceMember).toHaveBeenCalledWith('ws-1', 'user-1')
    })

    it('keeps the owner, who would leave a workspace that nobody looks after', async () => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce('owner')
      await expect(WorkspaceService.leaveWorkspace('user-1', 'ws-1')).rejects.toThrow(ForbiddenError)
      expect(mockRemoveWorkspaceMember).not.toHaveBeenCalled()
    })
  })

  describe('deleteWorkspace', () => {
    it('lets the owner delete it', async () => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce('owner')
      await WorkspaceService.deleteWorkspace('user-1', 'ws-1')
      expect(deleteWorkspace).toHaveBeenCalledWith('ws-1')
    })

    it.each([
      ['a member', 'member' as const, ForbiddenError],
      ['a stranger', null, NotFoundError],
    ])('refuses %s', async (_, role, error) => {
      mockGetWorkspaceMemberRole.mockResolvedValueOnce(role)
      await expect(WorkspaceService.deleteWorkspace('user-1', 'ws-1')).rejects.toThrow(error)
      expect(deleteWorkspace).not.toHaveBeenCalled()
    })
  })
})
