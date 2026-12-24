/** Connects and disconnects a user's Google Drive and Dropbox accounts. */

import { findUserById } from '#/shared/db/users.queries.server';
import { ValidationError } from '#/shared/http/errors';
import {
  updateGoogleTokens,
  clearGoogleTokens,
  updateDropboxTokens,
  clearDropboxTokens,
} from './cloud-tokens.queries.server';
import { generateDropboxAuthUrl, exchangeDropboxCode, isDropboxConfigured } from './dropbox';
import { generateGoogleDriveAuthUrl, exchangeGoogleDriveCode, isDriveConfigured } from './google-drive';

export class CloudOAuthService {
  /**
   * Generate Google Drive OAuth authorization URL.
   */
  static getGoogleAuthUrl(redirectUri: string, state: string): string {
    return generateGoogleDriveAuthUrl(redirectUri, state);
  }

  /**
   * Generate Dropbox OAuth authorization URL.
   */
  static getDropboxAuthUrl(redirectUri: string, state: string): string {
    return generateDropboxAuthUrl(redirectUri, state);
  }

  /**
   * Check if Google Drive is configured.
   */
  static isGoogleDriveConfigured(): boolean {
    return isDriveConfigured();
  }

  /**
   * Check if Dropbox is configured.
   */
  static isDropboxConfigured(): boolean {
    return isDropboxConfigured();
  }

  /**
   * Connect user's Google Drive account by exchanging OAuth code for tokens.
   */
  static async connectGoogleDrive(
    userId: string,
    code: string,
    redirectUri: string,
  ): Promise<void> {
    const user = await findUserById(userId);
    if (!user) throw new ValidationError('User not found');

    const tokens = await exchangeGoogleDriveCode(code, redirectUri);
    await updateGoogleTokens(userId, tokens.access_token, tokens.refresh_token ?? null, tokens.expires_in);
  }

  /**
   * Disconnect user's Google Drive.
   */
  static async disconnectGoogleDrive(userId: string): Promise<void> {
    const user = await findUserById(userId);
    if (!user) throw new ValidationError('User not found');

    await clearGoogleTokens(userId);
  }

  /**
   * Connect user's Dropbox account by exchanging OAuth code for tokens.
   */
  static async connectDropbox(
    userId: string,
    code: string,
    redirectUri: string,
  ): Promise<void> {
    const user = await findUserById(userId);
    if (!user) throw new ValidationError('User not found');

    const tokens = await exchangeDropboxCode(code, redirectUri);
    await updateDropboxTokens(userId, tokens.access_token, tokens.refresh_token ?? null, tokens.expires_in);
  }

  /**
   * Disconnect user's Dropbox.
   */
  static async disconnectDropbox(userId: string): Promise<void> {
    const user = await findUserById(userId);
    if (!user) throw new ValidationError('User not found');

    await clearDropboxTokens(userId);
  }
}
