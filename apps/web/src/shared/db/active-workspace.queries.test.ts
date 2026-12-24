/**
 * Tests for active workspace provisioning.
 *
 * Tests verify the function implementations by exercising real workspace
 * functions against a mocked database layer.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('drizzle-orm', async (importOriginal) => {
  const actual = await importOriginal<typeof import('drizzle-orm')>();
  return { ...actual, eq: vi.fn(actual.eq), desc: vi.fn(actual.desc), inArray: vi.fn(actual.inArray) };
});

vi.mock('./client', () => {
  const mockQuery = {
    workspaces: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
  };

  const mockDb = {
    query: mockQuery,
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    transaction: vi.fn((cb: any) => cb(mockDb)),
  };

  return {
    db: mockDb,
  };
});

// We need to import after mocking to get the mocked db
import { db } from './client';
import { ensureActiveWorkspace } from './active-workspace.queries.server';

// Type helpers for mocked functions
const mockDbSelect = vi.mocked(db.select);
const mockDbInsert = vi.mocked(db.insert);
const mockDbUpdate = vi.mocked(db.update);
const mockDbTransaction = vi.mocked(db.transaction);

describe('ensureActiveWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockDbTransaction.mockImplementation((cb: any) => cb(db));
  });

  it('returns existing activeWorkspaceId if user already has one', async () => {
    const selectChain = {
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValueOnce([{ activeWorkspaceId: 'ws-123' }]),
        }),
      }),
    };
    // @ts-expect-error mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    const result = await ensureActiveWorkspace('user-1');

    expect(result).toBe('ws-123');
    expect(mockDbTransaction).not.toHaveBeenCalled();
  });

  it('creates workspace, adds owner as member, and updates user if no activeWorkspaceId', async () => {
    const selectChain = {
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValueOnce([{ activeWorkspaceId: null }]),
        }),
      }),
    };
    // @ts-expect-error mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    const insertReturning = vi.fn().mockResolvedValueOnce([{ id: 'ws-456' }]);
    const insertValuesWorkspace = vi.fn().mockReturnValue({ returning: insertReturning });
    const insertValuesMember = vi.fn().mockResolvedValueOnce(undefined);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockDbInsert.mockReturnValueOnce({ values: insertValuesWorkspace } as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockDbInsert.mockReturnValueOnce({ values: insertValuesMember } as any);

    const updateWhere = vi.fn().mockResolvedValueOnce(undefined);
    const updateSet = vi.fn().mockReturnValue({ where: updateWhere });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockDbUpdate.mockReturnValue({ set: updateSet } as any);

    const result = await ensureActiveWorkspace('user-1');

    expect(result).toBe('ws-456');
    expect(insertValuesWorkspace).toHaveBeenCalledWith({ name: 'Personal', userId: 'user-1' });
    expect(insertValuesMember).toHaveBeenCalledWith({ workspaceId: 'ws-456', userId: 'user-1', role: 'owner' });
    expect(updateSet).toHaveBeenCalledWith({ activeWorkspaceId: 'ws-456' });
  });

  it('returns null if user does not exist', async () => {
    const selectChain = {
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValueOnce([]),
        }),
      }),
    };
    // @ts-expect-error mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    const result = await ensureActiveWorkspace('nonexistent-user');

    expect(result).toBeNull();
    expect(mockDbTransaction).not.toHaveBeenCalled();
  });

  it('returns null if workspace insert returns nothing', async () => {
    const selectChain = {
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValueOnce([{ activeWorkspaceId: null }]),
        }),
      }),
    };
    // @ts-expect-error mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    const insertReturning = vi.fn().mockResolvedValueOnce([]);
    const insertValuesWorkspace = vi.fn().mockReturnValue({ returning: insertReturning });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockDbInsert.mockReturnValueOnce({ values: insertValuesWorkspace } as any);

    const result = await ensureActiveWorkspace('user-1');

    expect(result).toBeNull();
    expect(mockDbUpdate).not.toHaveBeenCalled();
  });
});
