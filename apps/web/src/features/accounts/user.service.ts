import { findUserById } from '#/shared/db/users.queries.server.ts'
import { ValidationError } from '#/shared/http/errors.ts'
import { updateUserProfile } from './users.queries.server.ts'

export interface UserData {
  id: string
  name: string | null
  email: string | null
  image: string | null
  avatarUrl: string | null
  activeWorkspaceId: string | null
  createdAt: Date
  /** False for someone who only logs in with Google. */
  hasPassword: boolean
}

export class UserService {
  static async getCurrentUser(userId: string): Promise<UserData> {
    const user = await findUserById(userId)

    if (!user) {
      throw new ValidationError('User not found')
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      avatarUrl: user.avatarUrl,
      activeWorkspaceId: user.activeWorkspaceId,
      createdAt: user.createdAt,
      hasPassword: Boolean(user.password),
    }
  }

  static async updateProfile(
    userId: string,
    data: { name?: string | undefined; avatarUrl?: string | null | undefined },
  ): Promise<UserData> {
    const user = await findUserById(userId)
    if (!user) {
      throw new ValidationError('User not found')
    }

    const updated = await updateUserProfile(userId, {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.avatarUrl !== undefined && { avatarUrl: data.avatarUrl }),
    })

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      image: updated.image,
      avatarUrl: updated.avatarUrl,
      activeWorkspaceId: updated.activeWorkspaceId,
      createdAt: updated.createdAt,
      hasPassword: Boolean(updated.password),
    }
  }
}
