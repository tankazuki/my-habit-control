import type { TokenProvider } from "@/lib/auth/types";
import { DRIVE_API_BASE, driveFetch } from "./client";
import { escapeDriveQueryValue } from "./query";

/** setup-google-cloud.md §7 準拠のフォルダ名 */
export const HABITS_FOLDER_NAME = "habits";

const FOLDER_MIME_TYPE = "application/vnd.google-apps.folder";

interface DriveFileListResponse {
  files?: { id: string; name: string }[];
}

async function findFolderId(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch,
  name: string
): Promise<string | null> {
  const q = `mimeType='${FOLDER_MIME_TYPE}' and name='${escapeDriveQueryValue(name)}' and trashed=false`;
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(
    "files(id,name)"
  )}&spaces=drive`;
  const res = await driveFetch(tokenProvider, fetchImpl, url);
  const body = (await res.json()) as DriveFileListResponse;
  return body.files?.[0]?.id ?? null;
}

async function createFolder(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch,
  name: string
): Promise<string> {
  const res = await driveFetch(tokenProvider, fetchImpl, `${DRIVE_API_BASE}/files?fields=id`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: FOLDER_MIME_TYPE }),
  });
  const body = (await res.json()) as { id: string };
  return body.id;
}

/**
 * habitsフォルダのIDを返す。存在しなければ作成する。
 * drive.file スコープのため、アプリが作成したフォルダのみが検索・作成の対象になる。
 */
export async function ensureHabitsFolder(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  const existing = await findFolderId(tokenProvider, fetchImpl, HABITS_FOLDER_NAME);
  if (existing) return existing;
  return createFolder(tokenProvider, fetchImpl, HABITS_FOLDER_NAME);
}
