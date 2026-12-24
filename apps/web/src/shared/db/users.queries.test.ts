/**
 * Tests for shared user queries.
 *
 * Tests verify the function implementations by exercising real queries
 * against a mocked database layer.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  findUserById,
} from './users.queries.server';

// Mock the db module
vi.mock('./client', () => {
  const mockQuery = {
    users: {
      findFirst: vi.fn(),
    },
  };

  const mockDb = {
    query: mockQuery,
  };

  return {
    db: mockDb,
  };
});

// We need to import after mocking to get the mocked db
import { db } from './client';

// Type helpers for mocked functions
const mockDbQuery = vi.mocked(db.query);

describe('findUserById', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns user when found', async () => {
    const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test' };
    // @ts-expect-error - mock setup for testing
    mockDbQuery.users.findFirst.mockResolvedValueOnce(mockUser);

    const result = await findUserById('user-1');
    expect(result).toEqual(mockUser);
  });

  it('returns null when user not found', async () => {
    // @ts-expect-error - mock setup for testing
    mockDbQuery.users.findFirst.mockResolvedValueOnce(undefined);

    const result = await findUserById('nonexistent');
    expect(result).toBeNull();
  });
});
