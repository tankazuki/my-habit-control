/**
 * Google Identity Services（Token Client モデル）の最小限のアンビエント型。
 * setup-google-cloud.md §4 準拠でスコープは drive.file のみ採用する。
 */
export const DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file";

export interface GisTokenResponse {
  access_token: string;
  expires_in: number;
  error?: string;
  error_description?: string;
}

export interface GisTokenErrorResponse {
  type: string;
  message?: string;
}

export interface GisTokenClientConfig {
  client_id: string;
  scope: string;
  callback: (response: GisTokenResponse) => void;
  /**
   * ユーザーが同意ポップアップを閉じた場合・ポップアップがブロックされた場合等、
   * callback が呼ばれずに失敗するケースで発火する。未設定だとPromiseが永久に未解決になる。
   */
  error_callback?: (error: GisTokenErrorResponse) => void;
}

export interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

export interface GisRevokeResponse {
  successful: boolean;
  error?: string;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: GisTokenClientConfig) => GisTokenClient;
  revoke: (accessToken: string, callback?: (response: GisRevokeResponse) => void) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: GoogleAccountsOAuth2;
      };
    };
  }
}
