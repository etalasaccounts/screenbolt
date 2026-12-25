import type { Seats } from '#/shared/db/seats.queries.server.ts'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '#/shared/http/errors.ts'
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

export interface WorkspaceData {
  id: string
  name: string
  videoCount: number
  memberCount: number
}

export interface WorkspaceMemberData {
  userId: string
  name: string | null
  email: string | null
  image: string | null
  role: 'owner' | 'member'
  joinedAt: string
}

export interface WorkspaceInviteData {
  token: string
  expiresAt: string
}

/** Whether someone new can join: yes, no because each paid seat is taken, or no because the owner is not on Business. */
export type Room = 'open' | 'full' | 'needs-business'

function roomIn(seats: Seats | null): Room {
  if (!seats?.hasBusiness) return 'needs-business'
  return seats.people < seats.seats ? 'open' : 'full'
}

export class WorkspaceService {
  static async getWorkspacesForUser(userId: string): Promise<WorkspaceData[]> {
    return getWorkspacesForUser(userId)
  }

  static async createWorkspace(userId: string, name: string): Promise<WorkspaceData> {
    if (!name?.trim()) {
      throw new ValidationError('Workspace name is required')
    }

    const workspace = await createWorkspace(userId, name)

    return {
      id: workspace.id,
      name: workspace.name,
      videoCount: 0,
      memberCount: 1,
    }
  }

  static async switchWorkspace(userId: string, workspaceId: string): Promise<{ id: string }> {
    if (!workspaceId) {
      throw new ValidationError('Workspace ID is required')
    }

    const workspace = await setActiveWorkspace(userId, workspaceId)
    if (!workspace) {
      throw new NotFoundError('Workspace not found or does not belong to you')
    }

    return { id: workspace.id }
  }

  static async getWorkspace(workspaceId: string): Promise<WorkspaceData | null> {
    return getWorkspace(workspaceId)
  }

  static async createInvite(userId: string, workspaceId: string): Promise<WorkspaceInviteData> {
    const member = await isWorkspaceMember(workspaceId, userId)
    if (!member) {
      throw new ForbiddenError('You are not a member of this workspace')
    }

    const room = roomIn(await getSeatsOfWorkspace(workspaceId))
    if (room !== 'open') {
      throw new ForbiddenError(room === 'full' ? 'Every seat is taken' : 'Inviting people comes with Business')
    }

    const existing = await findActiveInvite(workspaceId)
    const invite = existing ?? (await createInvite(workspaceId, userId))

    return { token: invite.token, expiresAt: invite.expiresAt.toISOString() }
  }

  static async getInvitePreview(token: string) {
    return getInvitePreview(token)
  }

  static async acceptInvite(token: string, userId: string): Promise<{ workspaceId: string }> {
    const invite = await getInviteByToken(token)
    const isValid = !!invite && invite.status === 'active' && invite.expiresAt.getTime() > Date.now()
    if (!invite || !isValid) {
      throw new ValidationError('This invite link is invalid or has expired')
    }

    const alreadyMember = await isWorkspaceMember(invite.workspaceId, userId)
    if (!alreadyMember && !(await takeSeat(invite.workspaceId, userId))) {
      throw new ConflictError('There is no free seat in this workspace')
    }

    await setActiveWorkspace(userId, invite.workspaceId)

    return { workspaceId: invite.workspaceId }
  }

  static async renameWorkspace(
    userId: string,
    workspaceId: string,
    name: string,
  ): Promise<Pick<WorkspaceData, 'id' | 'name'>> {
    if (!name?.trim()) {
      throw new ValidationError('Workspace name is required')
    }

    const userRole = await getWorkspaceMemberRole(workspaceId, userId)
    if (userRole !== 'owner') {
      throw new ForbiddenError('Only workspace owners can rename the workspace')
    }

    const workspace = await renameWorkspace(workspaceId, name.trim())
    if (!workspace) {
      throw new NotFoundError('Workspace not found')
    }

    return {
      id: workspace.id,
      name: workspace.name,
    }
  }

  static async listMembers(
    userId: string,
    workspaceId: string,
  ): Promise<{ members: WorkspaceMemberData[]; viewerRole: 'owner' | 'member'; room: Room }> {
    const userRole = await getWorkspaceMemberRole(workspaceId, userId)
    if (!userRole) {
      throw new ForbiddenError('You are not a member of this workspace')
    }

    const [members, seats] = await Promise.all([listWorkspaceMembers(workspaceId), getSeatsOfWorkspace(workspaceId)])
    const sorted = members.sort((a, b) => {
      if (a.role === 'owner' && b.role !== 'owner') return -1
      if (a.role !== 'owner' && b.role === 'owner') return 1
      return a.createdAt.getTime() - b.createdAt.getTime()
    })

    return {
      members: sorted.map((m) => ({
        userId: m.userId,
        name: m.name,
        email: m.email,
        image: m.image,
        role: m.role,
        joinedAt: m.createdAt.toISOString(),
      })),
      viewerRole: userRole,
      room: roomIn(seats),
    }
  }

  static async removeMember(
    actingUserId: string,
    workspaceId: string,
    targetUserId: string,
  ): Promise<{ removed: true }> {
    const actingUserRole = await getWorkspaceMemberRole(workspaceId, actingUserId)
    if (actingUserRole !== 'owner') {
      throw new ForbiddenError('Only workspace owners can remove members')
    }

    const targetRole = await getWorkspaceMemberRole(workspaceId, targetUserId)
    if (!targetRole) {
      throw new NotFoundError('This person is not a member of the workspace')
    }

    if (actingUserId === targetUserId) {
      throw new ValidationError('You cannot remove yourself')
    }

    if (targetRole === 'owner') {
      throw new ValidationError('Workspace owners cannot be removed')
    }

    await removeWorkspaceMember(workspaceId, targetUserId)

    return { removed: true }
  }

  /** Someone who leaves needs a new invite. The next request moves them to another workspace. */
  static async leaveWorkspace(userId: string, workspaceId: string): Promise<void> {
    const role = await getWorkspaceMemberRole(workspaceId, userId)
    if (!role) throw new NotFoundError('Workspace not found')
    if (role === 'owner') throw new ForbiddenError('The owner cannot leave the workspace')

    await removeWorkspaceMember(workspaceId, userId)
  }

  /** Also deletes the videos in it. */
  static async deleteWorkspace(userId: string, workspaceId: string): Promise<void> {
    const role = await getWorkspaceMemberRole(workspaceId, userId)
    if (!role) throw new NotFoundError('Workspace not found')
    if (role !== 'owner') throw new ForbiddenError('Only the owner can delete the workspace')

    await deleteWorkspace(workspaceId)
  }
}
