import { ReauthRequiredError } from "@/lib/auth/errors";
import type { TokenProvider } from "@/lib/auth/types";
import { DriveApiError } from "./errors";

export const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
export const DRIVE_UPLOAD_BASE = "https://www.googleapis.com/upload/drive/v3";

/**
 * 認証付きでDrive APIを呼び出す最下層のfetchラッパー。
 * - tokenProvider() が投げる ReauthRequiredError/NotAuthenticatedError はそのまま伝播させる
 * - レスポンスが401の場合も ReauthRequiredError を投げる（トークン取得後に外部から失効した場合の保険）
 * - それ以外の非ok応答は DriveApiError を投げる。リトライは行わない（1-3のスコープ）
 */
export async function driveFetch(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch,
  input: string,
  init?: RequestInit
): Promise<Response> {
  const accessToken = await tokenProvider();
  const response = await fetchImpl(input, {
    ...init,
    headers: {
      ...init?.headers,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    throw new ReauthRequiredError("Google Driveの認証が切れました。再ログインしてください。");
  }

  if (!response.ok) {
    const body = await response.text().catch(() => undefined);
    throw new DriveApiError(
      `Drive API error: ${response.status} ${response.statusText}`,
      response.status,
      { body }
    );
  }

  return response;
}
