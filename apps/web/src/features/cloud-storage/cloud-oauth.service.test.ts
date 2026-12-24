/* eslint-disable @typescript-eslint/no-explicit-any */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { findUserById } from '#/shared/db/users.queries.server';
import { ValidationError } from '#/shared/http/errors';
import { CloudOAuthService } from './cloud-oauth.service';
import {
  updateGoogleTokens,
  clearGoogleTokens,
  updateDropboxTokens,
  clearDropboxTokens,
} from './cloud-tokens.queries.server';
import { exchangeDropboxCode } from './dropbox';
import { exchangeGoogleDriveCode } from './google-drive';

vi.mock('#/shared/db/users.queries.server', () => ({ findUserById: vi.fn() }));
vi.mock('./cloud-tokens.queries.server', () => ({
  updateGoogleTokens: vi.fn(),
  clearGoogleTokens: vi.fn(),
  updateDropboxTokens: vi.fn(),
  clearDropboxTokens: vi.fn(),
}));
vi.mock('./google-drive', () => ({
  generateGoogleDriveAuthUrl: vi.fn(),
  exchangeGoogleDriveCode: vi.fn(),
  isDriveConfigured: vi.fn(() => true),
}));
vi.mock('./dropbox', () => ({
  generateDropboxAuthUrl: vi.fn(),
  exchangeDropboxCode: vi.fn(),
  isDropboxConfigured: vi.fn(() => true),
}));

const mockFindUserById = vi.mocked(findUserById);
const mockUpdateGoogleTokens = vi.mocked(updateGoogleTokens);
const mockClearGoogleTokens = vi.mocked(clearGoogleTokens);
const mockUpdateDropboxTokens = vi.mocked(updateDropboxTokens);
const mockClearDropboxTokens = vi.mocked(clearDropboxTokens);
const mockExchangeGoogleDriveCode = vi.mocked(exchangeGoogleDriveCode);
const mockExchangeDropboxCode = vi.mocked(exchangeDropboxCode);

describe('CloudOAuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('connectGoogleDrive', () => {
    it('connects Google Drive for user', async () => {
      mockFindUserById.mockResolvedValueOnce({ id: 'user-1' } as any);
      mockExchangeGoogleDriveCode.mockResolvedValueOnce({
        access_token: 'access-token',
        refresh_token: 'refresh-token',
        expires_in: 3600,
      });

      await CloudOAuthService.connectGoogleDrive('user-1', 'auth-code', 'https://redirect');

      expect(mockUpdateGoogleTokens).toHaveBeenCalledWith(
        'user-1',
        'access-token',
        'refresh-token',
        3600
      );
    });

    it('throws ValidationError if user not found', async () => {
      mockFindUserById.mockResolvedValueOnce(null);

      await expect(
        CloudOAuthService.connectGoogleDrive('user-1', 'code', 'https://redirect')
      ).rejects.toThrow(ValidationError);
      expect.assertions(1);
    });
  });

  describe('disconnectGoogleDrive', () => {
    it('clears Google Drive tokens', async () => {
      mockFindUserById.mockResolvedValueOnce({ id: 'user-1' } as any);

      await CloudOAuthService.disconnectGoogleDrive('user-1');

      expect(mockClearGoogleTokens).toHaveBeenCalledWith('user-1');
    });

    it('throws ValidationError if user not found', async () => {
      mockFindUserById.mockResolvedValueOnce(null);

      await expect(
        CloudOAuthService.disconnectGoogleDrive('user-1')
      ).rejects.toThrow(ValidationError);
      expect.assertions(1);
    });
  });

  describe('connectDropbox', () => {
    it('connects Dropbox for user', async () => {
      mockFindUserById.mockResolvedValueOnce({ id: 'user-1' } as any);
      mockExchangeDropboxCode.mockResolvedValueOnce({
        access_token: 'access-token',
        refresh_token: 'refresh-token',
        expires_in: 3600,
      });

      await CloudOAuthService.connectDropbox('user-1', 'auth-code', 'https://redirect');

      expect(mockUpdateDropboxTokens).toHaveBeenCalledWith(
        'user-1',
        'access-token',
        'refresh-token',
        3600
      );
    });

    it('throws ValidationError if user not found', async () => {
      mockFindUserById.mockResolvedValueOnce(null);

      await expect(
        CloudOAuthService.connectDropbox('user-1', 'code', 'https://redirect')
      ).rejects.toThrow(ValidationError);
      expect.assertions(1);
    });
  });

  describe('disconnectDropbox', () => {
    it('clears Dropbox tokens', async () => {
      mockFindUserById.mockResolvedValueOnce({ id: 'user-1' } as any);

      await CloudOAuthService.disconnectDropbox('user-1');

      expect(mockClearDropboxTokens).toHaveBeenCalledWith('user-1');
    });

    it('throws ValidationError if user not found', async () => {
      mockFindUserById.mockResolvedValueOnce(null);

      await expect(
        CloudOAuthService.disconnectDropbox('user-1')
      ).rejects.toThrow(ValidationError);
      expect.assertions(1);
    });
  });
});
