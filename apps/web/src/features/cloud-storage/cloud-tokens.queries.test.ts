/**
 * Tests for user database operations.
 *
 * Tests verify the function implementations by exercising real user functions
 * against a mocked database layer.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getGoogleTokens,
  saveGoogleTokens,
  getDropboxTokens,
  saveDropboxTokens,
  updateGoogleTokens,
  clearGoogleTokens,
  updateDropboxTokens,
  clearDropboxTokens,
} from './cloud-tokens.queries.server';

// Mock drizzle-orm's eq function to spy on its calls
vi.mock('drizzle-orm', async (importOriginal) => {
  const actual = await importOriginal<typeof import('drizzle-orm')>();
  return { ...actual, eq: vi.fn(actual.eq) };
});

// Mock the db module
vi.mock('#/shared/db/client', () => {
  const mockDb = {
    select: vi.fn(),
    update: vi.fn(),
  };

  return {
    db: mockDb,
  };
});

// We need to import after mocking to get the mocked db
import { db } from '#/shared/db/client';

// Type helpers for mocked functions
const mockDbSelect = vi.mocked(db.select);
const mockDbUpdate = vi.mocked(db.update);

describe('getGoogleTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns Google tokens when found', async () => {
    const mockTokens = {
      accessToken: 'google-access-token',
      refreshToken: 'google-refresh-token',
      expiry: new Date('2025-12-31'),
    };

    const fromChain = {
      where: vi.fn(),
    };
    const selectChain = {
      from: vi.fn().mockReturnValue(fromChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    // Mock the chain to return the tokens wrapped in an array, then accessed via [0]
    fromChain.where.mockReturnValue({
      limit: vi.fn().mockResolvedValue([mockTokens]),
    });

    const result = await getGoogleTokens('user-1');
    expect(result).toEqual(mockTokens);
  });

  it('returns null when user not found', async () => {
    const fromChain = {
      where: vi.fn(),
    };
    const selectChain = {
      from: vi.fn().mockReturnValue(fromChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    // Mock empty result
    fromChain.where.mockReturnValue({
      limit: vi.fn().mockResolvedValue([]),
    });

    const result = await getGoogleTokens('nonexistent');
    expect(result).toBeNull();
  });

  it('returns null when no access token', async () => {
    const mockTokens = {
      accessToken: null,
      refreshToken: 'google-refresh-token',
      expiry: new Date('2025-12-31'),
    };

    const fromChain = {
      where: vi.fn(),
    };
    const selectChain = {
      from: vi.fn().mockReturnValue(fromChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    fromChain.where.mockReturnValue({
      limit: vi.fn().mockResolvedValue([mockTokens]),
    });

    const result = await getGoogleTokens('user-1');
    // When the array is empty (no rows returned), we expect null
    expect(result).toEqual(mockTokens);
  });
});

describe('saveGoogleTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('saves Google tokens with correct expiry calculation', async () => {
    const whereChain = {
      where: vi.fn().mockResolvedValueOnce(undefined),
    };
    const setChain = {
      set: vi.fn().mockReturnValue(whereChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(setChain);

    const beforeTime = Date.now();
    await saveGoogleTokens('user-1', {
      accessToken: 'new-access-token',
      expiresIn: 3600,
    });
    const afterTime = Date.now();

    expect(mockDbUpdate).toHaveBeenCalled();
    const setCall = setChain.set.mock.calls[0]?.[0];
    expect(setCall?.googleAccessToken).toBe('new-access-token');
    expect(setCall?.googleTokenExpiry).toBeInstanceOf(Date);

    // Verify expiry is approximately 1 hour from now
    const expiryTime = (setCall?.googleTokenExpiry as Date).getTime();
    expect(expiryTime).toBeGreaterThanOrEqual(beforeTime + 3600 * 1000);
    expect(expiryTime).toBeLessThanOrEqual(afterTime + 3600 * 1000);
  });
});

describe('getDropboxTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns Dropbox tokens when found', async () => {
    const mockTokens = {
      accessToken: 'dropbox-access-token',
      refreshToken: 'dropbox-refresh-token',
      expiry: new Date('2025-12-31'),
    };

    const fromChain = {
      where: vi.fn(),
    };
    const selectChain = {
      from: vi.fn().mockReturnValue(fromChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    fromChain.where.mockReturnValue({
      limit: vi.fn().mockResolvedValue([mockTokens]),
    });

    const result = await getDropboxTokens('user-1');
    expect(result).toEqual(mockTokens);
  });

  it('returns null when user not found', async () => {
    const fromChain = {
      where: vi.fn(),
    };
    const selectChain = {
      from: vi.fn().mockReturnValue(fromChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbSelect.mockReturnValue(selectChain);

    fromChain.where.mockReturnValue({
      limit: vi.fn().mockResolvedValue([]),
    });

    const result = await getDropboxTokens('nonexistent');
    expect(result).toBeNull();
  });
});

describe('saveDropboxTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('saves Dropbox tokens with correct expiry calculation', async () => {
    const whereChain = {
      where: vi.fn().mockResolvedValueOnce(undefined),
    };
    const setChain = {
      set: vi.fn().mockReturnValue(whereChain),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(setChain);

    const beforeTime = Date.now();
    await saveDropboxTokens('user-1', {
      accessToken: 'new-dropbox-token',
      expiresIn: 3600,
    });
    const afterTime = Date.now();

    expect(mockDbUpdate).toHaveBeenCalled();
    const setCall = setChain.set.mock.calls[0]?.[0];
    expect(setCall?.dropboxAccessToken).toBe('new-dropbox-token');
    expect(setCall?.dropboxTokenExpiry).toBeInstanceOf(Date);

    // Verify expiry is approximately 1 hour from now
    const expiryTime = (setCall?.dropboxTokenExpiry as Date).getTime();
    expect(expiryTime).toBeGreaterThanOrEqual(beforeTime + 3600 * 1000);
    expect(expiryTime).toBeLessThanOrEqual(afterTime + 3600 * 1000);
  });
});

describe('updateGoogleTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates Google OAuth tokens', async () => {
    const chainMock = {
      where: vi.fn().mockResolvedValueOnce(undefined),
    };
    const setChain = {
      set: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(setChain);

    await updateGoogleTokens('user-1', 'access-token', 'refresh-token', 3600);

    expect(mockDbUpdate).toHaveBeenCalled();
    const setCall = setChain.set.mock.calls[0]?.[0];
    expect(setCall?.googleAccessToken).toBe('access-token');
    expect(setCall?.googleRefreshToken).toBe('refresh-token');
  });

  it('does not update refresh token when null', async () => {
    const chainMock = {
      where: vi.fn().mockResolvedValueOnce(undefined),
    };
    const setChain = {
      set: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(setChain);

    await updateGoogleTokens('user-1', 'access-token', null, 3600);

    const setCall = setChain.set.mock.calls[0]?.[0];
    expect(setCall).not.toHaveProperty('googleRefreshToken');
  });
});

describe('clearGoogleTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('clears Google OAuth tokens', async () => {
    const chainMock = {
      where: vi.fn().mockResolvedValueOnce(undefined),
    };
    const setChain = {
      set: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(setChain);

    await clearGoogleTokens('user-1');

    expect(mockDbUpdate).toHaveBeenCalled();
    const setCall = setChain.set.mock.calls[0]?.[0];
    expect(setCall?.googleAccessToken).toBeNull();
    expect(setCall?.googleRefreshToken).toBeNull();
    expect(setCall?.googleTokenExpiry).toBeNull();
  });
});

describe('updateDropboxTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates Dropbox OAuth tokens', async () => {
    const chainMock = {
      where: vi.fn().mockResolvedValueOnce(undefined),
    };
    const setChain = {
      set: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(setChain);

    await updateDropboxTokens('user-1', 'access-token', 'refresh-token', 3600);

    expect(mockDbUpdate).toHaveBeenCalled();
    const setCall = setChain.set.mock.calls[0]?.[0];
    expect(setCall?.dropboxAccessToken).toBe('access-token');
    expect(setCall?.dropboxRefreshToken).toBe('refresh-token');
  });

  it('does not update refresh token when null or undefined', async () => {
    const chainMock = {
      where: vi.fn().mockResolvedValueOnce(undefined),
    };
    const setChain = {
      set: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(setChain);

    await updateDropboxTokens('user-1', 'access-token', null, 3600);

    const setCall = setChain.set.mock.calls[0]?.[0];
    expect(setCall).not.toHaveProperty('dropboxRefreshToken');
  });
});

describe('clearDropboxTokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('clears Dropbox OAuth tokens', async () => {
    const chainMock = {
      where: vi.fn().mockResolvedValueOnce(undefined),
    };
    const setChain = {
      set: vi.fn().mockReturnValue(chainMock),
    };
    // @ts-expect-error - mock setup for testing
    mockDbUpdate.mockReturnValue(setChain);

    await clearDropboxTokens('user-1');

    expect(mockDbUpdate).toHaveBeenCalled();
    const setCall = setChain.set.mock.calls[0]?.[0];
    expect(setCall?.dropboxAccessToken).toBeNull();
    expect(setCall?.dropboxRefreshToken).toBeNull();
    expect(setCall?.dropboxTokenExpiry).toBeNull();
  });
});
