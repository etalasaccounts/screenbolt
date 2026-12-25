/** Signup, password verification and profile changes. */

import bcrypt from 'bcryptjs'
import { findUserById } from '#/shared/db/users.queries.server.ts'
import { ConflictError, ValidationError } from '#/shared/http/errors.ts'
import {
  createUserWithPassword,
  createUserWithWorkspace,
  findUserByEmail,
  updateUserPassword,
  updateUserProfile,
} from './users.queries.server.ts'

export interface SignupInput {
  email: string
  password: string
  name?: string
}

export interface AuthUserData {
  id: string
  email: string
  name: string | null
}

/**
 * An existing user's profile. Unlike {@link AuthUserData}, email is optional:
 * accounts created through an OAuth provider may have no email on record.
 */
export type UserProfileData = Omit<AuthUserData, 'email'> & {
  email: string | null
}

export class AuthService {
  /**
   * Sign up a new user with email and password.
   *
   * @throws ValidationError if email or password is invalid
   * @throws ConflictError if email already registered
   */
  static async signup(input: SignupInput): Promise<AuthUserData> {
    const { email, password, name = '' } = input

    // Validate email
    if (!email?.includes('@')) {
      throw new ValidationError('Invalid email format')
    }

    // Validate password
    if (!password || password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters')
    }

    // Check for existing user
    const existing = await findUserByEmail(email)
    if (existing) {
      throw new ConflictError('Email already registered')
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user
    const user = await createUserWithPassword(email, hashedPassword, name)

    return {
      id: user.id,
      email: user.email,
      name: user.name,
    }
  }

  /**
   * Sign up a new user and create a default "Personal" workspace.
   * Performs both operations in a single database transaction.
   *
   * @throws ValidationError if email or password is invalid
   * @throws ConflictError if email already registered
   */
  static async signupWithWorkspace(input: SignupInput): Promise<AuthUserData & { activeWorkspaceId: string }> {
    const { email, password, name = '' } = input

    // Validate email
    if (!email?.includes('@')) {
      throw new ValidationError('Invalid email format')
    }

    // Validate password
    if (!password || password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters')
    }

    // Check for existing user
    const existing = await findUserByEmail(email)
    if (existing) {
      throw new ConflictError('Email already registered')
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user + workspace in transaction (handled at db layer)
    const result = await createUserWithWorkspace(email, hashedPassword, name)

    return {
      id: result.id,
      email: result.email as string,
      name: result.name,
      activeWorkspaceId: result.activeWorkspaceId,
    }
  }

  /**
   * Verify a password against a stored hash.
   */
  static async verifyPassword(storedHash: string, inputPassword: string): Promise<boolean> {
    try {
      return await bcrypt.compare(inputPassword, storedHash)
    } catch {
      return false
    }
  }

  /** Returns false when the current password is wrong. An account that only uses Google has none. */
  static async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<boolean> {
    const user = await findUserById(userId)
    if (!user?.password || !(await AuthService.verifyPassword(user.password, currentPassword))) return false

    await updateUserPassword(userId, await bcrypt.hash(newPassword, 10))
    return true
  }

  /**
   * Update user profile.
   */
  static async updateProfile(userId: string, data: { name?: string; email?: string }): Promise<UserProfileData> {
    const user = await findUserById(userId)
    if (!user) throw new ValidationError('User not found')

    if (data.email && data.email !== user.email) {
      const existing = await findUserByEmail(data.email)
      if (existing) throw new ConflictError('Email already in use')
    }

    const updated = await updateUserProfile(userId, data)

    return {
      id: updated.id,
      email: updated.email,
      name: updated.name,
    }
  }
}
