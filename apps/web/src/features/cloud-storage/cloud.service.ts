import { getGoogleAccessToken, getDropboxAccessToken } from "./cloud-tokens.queries.server";
import { isDriveConfigured } from "./google-drive";
import { isDropboxConfigured } from "./dropbox";

export interface CloudConfig {
  drive: { configured: boolean; connected: boolean };
  dropbox: { configured: boolean; connected: boolean };
}

export class CloudService {
  static async getCloudConnections(userId: string): Promise<CloudConfig> {
    const [googleToken, dropboxToken] = await Promise.all([
      getGoogleAccessToken(userId),
      getDropboxAccessToken(userId),
    ]);

    return {
      drive: {
        configured: isDriveConfigured(),
        connected: !!googleToken,
      },
      dropbox: {
        configured: isDropboxConfigured(),
        connected: !!dropboxToken,
      },
    };
  }
}
