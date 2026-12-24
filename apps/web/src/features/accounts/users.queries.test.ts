/**
 * Tests for auth database operations.
 *
 * Tests verify the function implementations by exercising real auth functions
 * against a mocked database layer.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  findUserByEmail,
  createUserWithPassword,
  updateUserProfile,
  createUserWithWorkspace,
} from './users.queries.server';

// Mock drizzle-orm's eq function to spy on its calls
vi.mock('drizzle-orm', async (importOriginal) => {
  const actual = await importOriginal<typeof import('drizzle-orm')>();
  return { ...actual, eq: vi.fn(actual.eq) };
});

// Mock the db module
vi.mock('#/shared/db/client', () => {
  const mockQuery = {
    users: {
      findFirst: vi.fn(),
    },
  };

  const mockDb = {
    query: mockQuery,
    insert: vi.fn(),
    update: vi.fn(),
    transaction: vi.fn((cb: (db: typeof mockDb) => Promise<unknown>) => cb(mockDb)),
  };

  return {
    db: mockDb,
  };
});

// We need to import after mocking to get the mocked db
import { db } from '#/shared/db/client';
import { eq } from 'drizzle-orm';

// Type helpers for mocked functions
const mockDbQuery = vi.mocked(db.query);
const mockDbInsert = vi.mocked(db.insert);
const mockDbUpdate = vi.mocked(db.update);

describe('findUserByEmail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns user when found', async () => {
    const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test' };
    // @ts-expect-error - mock setup for testing
    mockDbQuery.users.findFirst.mockResolvedValueOnce(mockUser);

    const result = await findUserByEmail('test@example.com');
    expect(result).toEqual(mockUser);
  });

  it('returns null when user not found', async () => {
    // @ts-expect-error - mock setup for testing
    mockDbQuery.users.findFirst.mockResolvedValueOnce(undefined);

    const result = await findUserByEmail('notfound@example.com');
    expect(result).toBeNull();
  });

  it('normalizes email to lowercase', async () => {
    const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test' };
    // @ts-expect-error - mock setup for testing
    mockDbQuery.users.findFirst.mockResolvedValueOnce(mockUser);

    await findUserByEmail('TEST@EXAMPLE.COM');

    // Spy on eq and verify it was called with the lowercased email
    const mockEq = vi.mocked(eq);
    expect(mockEq).toHaveBeenCalledWith(
      expect.anything(),
      'test@example.com'
    );
  });
});

describe('createUserWithPassword', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a user with email and password', async () => {
    const mockUser = {
      id: 'user-1',
      email: 'new@example.com',
      name: 'New User',
      password: 'hashed',
    };
    const chainMock = {
      returning: vi.fn().mockResolvedValueOnce([mockUser]),
    };
    const insertChain = {
      values: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbInsert.mockReturnValue(insertChain);

    const result = await createUserWithPassword(
      'new@example.com',
      'hashed',
      'New User'
    );

    expect(result).toEqual(mockUser);
  });

  it('normalizes email to lowercase', async () => {
    const mockUser = {
      id: 'user-1',
      email: 'new@example.com',
      name: 'New User',
      password: 'hashed',
    };
    const chainMock = {
      returning: vi.fn().mockResolvedValueOnce([mockUser]),
    };
    const insertChain = {
      values: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbInsert.mockReturnValue(insertChain);

    await createUserWithPassword('NEW@EXAMPLE.COM', 'hashed', 'New User');

    const valuesCall = insertChain.values.mock.calls[0]?.[0];
    expect(valuesCall?.email).toBe('new@example.com');
  });

  it('trims name whitespace', async () => {
    const mockUser = {
      id: 'user-1',
      email: 'new@example.com',
      name: 'New User',
      password: 'hashed',
    };
    const chainMock = {
      returning: vi.fn().mockResolvedValueOnce([mockUser]),
    };
    const insertChain = {
      values: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbInsert.mockReturnValue(insertChain);

    await createUserWithPassword('new@example.com', 'hashed', '  New User  ');

    const valuesCall = insertChain.values.mock.calls[0]?.[0];
    expect(valuesCall?.name).toBe('New User');
  });
});

describe('updateUserProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates user name and email', async () => {
    const mockUser = { id: 'user-1', email: 'updated@example.com', name: 'Updated' };
    const whereChain = {
      returning: vi.fn().mockResolvedValueOnce([mockUser]),
    };
    const setChain = {
      where: vi.fn().mockReturnValue(whereChain),
    };
    const updateChain = {
      set: vi.fn().mockReturnValue(setChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(updateChain);

    const result = await updateUserProfile('user-1', {
      name: 'Updated',
      email: 'updated@example.com',
    });

    expect(result).toEqual(mockUser);
  });

  it('normalizes email to lowercase', async () => {
    const mockUser = { id: 'user-1', email: 'updated@example.com', name: 'Updated' };
    const whereChain = {
      returning: vi.fn().mockResolvedValueOnce([mockUser]),
    };
    const setChain = {
      where: vi.fn().mockReturnValue(whereChain),
    };
    const updateChain = {
      set: vi.fn().mockReturnValue(setChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(updateChain);

    await updateUserProfile('user-1', { email: 'UPDATED@EXAMPLE.COM' });

    const setCall = updateChain.set.mock.calls[0]?.[0];
    expect(setCall?.email).toBe('updated@example.com');
  });

  it('trims name whitespace', async () => {
    const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Updated' };
    const whereChain = {
      returning: vi.fn().mockResolvedValueOnce([mockUser]),
    };
    const setChain = {
      where: vi.fn().mockReturnValue(whereChain),
    };
    const updateChain = {
      set: vi.fn().mockReturnValue(setChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(updateChain);

    await updateUserProfile('user-1', { name: '  Updated  ' });

    const setCall = updateChain.set.mock.calls[0]?.[0];
    expect(setCall?.name).toBe('Updated');
  });
});

describe('createUserWithWorkspace', () => {
  beforeEach(() => vi.clearAllMocks());

  it('creates a user, a Personal workspace, and an owner membership row, then sets activeWorkspaceId', async () => {
    const userReturning = vi.fn().mockResolvedValueOnce([{ id: 'user-1', name: 'Ada', email: 'ada@example.com' }]);
    const userValues = vi.fn().mockReturnValue({ returning: userReturning });

    const workspaceReturning = vi.fn().mockResolvedValueOnce([{ id: 'ws-1' }]);
    const workspaceValues = vi.fn().mockReturnValue({ returning: workspaceReturning });

    const memberValues = vi.fn().mockResolvedValueOnce(undefined);

    mockDbInsert
      // @ts-expect-error - mock setup for testing
      .mockReturnValueOnce({ values: userValues })
      // @ts-expect-error - mock setup for testing
      .mockReturnValueOnce({ values: workspaceValues })
      // @ts-expect-error - mock setup for testing
      .mockReturnValueOnce({ values: memberValues });

    const updateWhere = vi.fn().mockResolvedValueOnce(undefined);
    const updateSet = vi.fn().mockReturnValue({ where: updateWhere });
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue({ set: updateSet });

    const result = await createUserWithWorkspace('ada@example.com', 'hashed', 'Ada');

    expect(result).toEqual({ id: 'user-1', name: 'Ada', email: 'ada@example.com', activeWorkspaceId: 'ws-1' });
    expect(memberValues).toHaveBeenCalledWith({ workspaceId: 'ws-1', userId: 'user-1', role: 'owner' });
    expect(updateSet).toHaveBeenCalledWith({ activeWorkspaceId: 'ws-1' });
  });
});
