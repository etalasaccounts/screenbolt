/**
 * Tests for AuthService.
 *
 * Tests verify signup validation, workspace creation, password verification, and profile updates.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConflictError, ValidationError } from '#/shared/http/errors.ts'

// Mock the database modules
vi.mock('./users.queries.server.ts', () => ({
  findUserByEmail: vi.fn(),
  createUserWithPassword: vi.fn(),
  createUserWithWorkspace: vi.fn(),
  updateUserProfile: vi.fn(),
  updateUserPassword: vi.fn(),
}))

vi.mock('#/shared/db/users.queries.server.ts', () => ({
  findUserById: vi.fn(),
}))

// Mock bcryptjs
vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn(async (password) => `hashed_${password}`),
    compare: vi.fn(async (inputPassword, hash) => {
      return hash === `hashed_${inputPassword}`
    }),
  },
}))

import { findUserById } from '#/shared/db/users.queries.server.ts'
import { AuthService } from './auth.service.ts'
import {
  createUserWithPassword,
  createUserWithWorkspace,
  findUserByEmail,
  updateUserPassword,
  updateUserProfile,
} from './users.queries.server.ts'

const mockFindUserByEmail = vi.mocked(findUserByEmail)
const mockFindUserById = vi.mocked(findUserById)
const mockCreateUserWithPassword = vi.mocked(createUserWithPassword)
const mockUpdateUserProfile = vi.mocked(updateUserProfile)
const mockCreateUserWithWorkspace = vi.mocked(createUserWithWorkspace)

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('signup', () => {
    it('creates a user with valid email and password', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'new@example.com',
        name: 'Test User',
      }
      mockFindUserByEmail.mockResolvedValueOnce(null)
      mockCreateUserWithPassword.mockResolvedValueOnce(mockUser as any)

      const result = await AuthService.signup({
        email: 'new@example.com',
        password: 'ValidPassword123',
        name: 'Test User',
      })

      expect(result).toEqual({
        id: 'user-1',
        email: 'new@example.com',
        name: 'Test User',
      })
      expect(mockCreateUserWithPassword).toHaveBeenCalled()
    })

    it('throws ValidationError if email is missing', async () => {
      await expect(
        AuthService.signup({
          email: '',
          password: 'ValidPassword123',
        }),
      ).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError if email has no @', async () => {
      await expect(
        AuthService.signup({
          email: 'invalidemail',
          password: 'ValidPassword123',
        }),
      ).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError if password is too short', async () => {
      await expect(
        AuthService.signup({
          email: 'test@example.com',
          password: 'short',
        }),
      ).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError if password is missing', async () => {
      await expect(
        AuthService.signup({
          email: 'test@example.com',
          password: '',
        }),
      ).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ConflictError if email already registered', async () => {
      mockFindUserByEmail.mockResolvedValueOnce({
        id: 'existing-user',
        email: 'test@example.com',
      } as any)

      await expect(
        AuthService.signup({
          email: 'test@example.com',
          password: 'ValidPassword123',
        }),
      ).rejects.toThrow(ConflictError)
      expect.assertions(1)
    })
  })

  describe('signupWithWorkspace', () => {
    it('creates user and workspace together', async () => {
      const mockResult = {
        id: 'user-1',
        email: 'new@example.com',
        name: 'Test User',
        activeWorkspaceId: 'ws-1',
      }
      mockFindUserByEmail.mockResolvedValueOnce(null)
      mockCreateUserWithWorkspace.mockResolvedValueOnce(mockResult as any)

      const result = await AuthService.signupWithWorkspace({
        email: 'new@example.com',
        password: 'ValidPassword123',
        name: 'Test User',
      })

      expect(result).toEqual({
        id: 'user-1',
        email: 'new@example.com',
        name: 'Test User',
        activeWorkspaceId: 'ws-1',
      })
    })

    it('throws ValidationError if email is invalid', async () => {
      await expect(
        AuthService.signupWithWorkspace({
          email: 'invalid',
          password: 'ValidPassword123',
        }),
      ).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ValidationError if password is too short', async () => {
      await expect(
        AuthService.signupWithWorkspace({
          email: 'test@example.com',
          password: 'short',
        }),
      ).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('throws ConflictError if email already exists', async () => {
      mockFindUserByEmail.mockResolvedValueOnce({ id: 'existing' } as any)

      await expect(
        AuthService.signupWithWorkspace({
          email: 'test@example.com',
          password: 'ValidPassword123',
        }),
      ).rejects.toThrow(ConflictError)
      expect.assertions(1)
    })
  })

  describe('verifyPassword', () => {
    it('returns true for matching password', async () => {
      const result = await AuthService.verifyPassword('hashed_password123', 'password123')
      expect(result).toBe(true)
    })

    it('returns false for non-matching password', async () => {
      const result = await AuthService.verifyPassword('hashed_password123', 'wrongpassword')
      expect(result).toBe(false)
    })
  })

  describe('changePassword', () => {
    it('saves a new password for someone who knows the current one', async () => {
      mockFindUserById.mockResolvedValueOnce({ id: 'user-1', password: 'hashed_current' } as any)

      expect(await AuthService.changePassword('user-1', 'current', 'new-password')).toBe(true)
      expect(updateUserPassword).toHaveBeenCalledWith('user-1', 'hashed_new-password')
    })

    it.each([
      ['the current password is wrong', 'hashed_other'],
      ['the account has no password', null],
    ])('changes nothing when %s', async (_, password) => {
      mockFindUserById.mockResolvedValueOnce({ id: 'user-1', password } as any)

      expect(await AuthService.changePassword('user-1', 'current', 'new-password')).toBe(false)
      expect(updateUserPassword).not.toHaveBeenCalled()
    })
  })

  describe('updateProfile', () => {
    it('updates user profile with new name and email', async () => {
      mockFindUserById.mockResolvedValueOnce({
        id: 'user-1',
        email: 'old@example.com',
        name: 'Old Name',
      } as any)
      mockFindUserByEmail.mockResolvedValueOnce(null)
      mockUpdateUserProfile.mockResolvedValueOnce({
        id: 'user-1',
        email: 'new@example.com',
        name: 'New Name',
      } as any)

      const result = await AuthService.updateProfile('user-1', {
        email: 'new@example.com',
        name: 'New Name',
      })

      expect(result).toEqual({
        id: 'user-1',
        email: 'new@example.com',
        name: 'New Name',
      })
    })

    it('throws ConflictError if new email already in use', async () => {
      mockFindUserById.mockResolvedValueOnce({
        id: 'user-1',
        email: 'old@example.com',
      } as any)
      mockFindUserByEmail.mockResolvedValueOnce({
        id: 'user-2',
        email: 'new@example.com',
      } as any)

      await expect(AuthService.updateProfile('user-1', { email: 'new@example.com' })).rejects.toThrow(ConflictError)
      expect.assertions(1)
    })

    it('throws ValidationError if user not found', async () => {
      mockFindUserById.mockResolvedValueOnce(null)

      await expect(AuthService.updateProfile('user-1', { name: 'New Name' })).rejects.toThrow(ValidationError)
      expect.assertions(1)
    })

    it('allows updating only name without email check', async () => {
      mockFindUserById.mockResolvedValueOnce({
        id: 'user-1',
        email: 'test@example.com',
        name: 'Old Name',
      } as any)
      mockUpdateUserProfile.mockResolvedValueOnce({
        id: 'user-1',
        email: 'test@example.com',
        name: 'New Name',
      } as any)

      await AuthService.updateProfile('user-1', { name: 'New Name' })

      expect(mockFindUserByEmail).not.toHaveBeenCalled()
    })
  })
})
