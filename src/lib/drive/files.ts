import type { TokenProvider } from "@/lib/auth/types";
import { DRIVE_API_BASE, DRIVE_UPLOAD_BASE, driveFetch } from "./client";
import { escapeDriveQueryValue } from "./query";

interface DriveFileListResponse {
  files?: { id: string; name: string }[];
}

/** 指定フォルダ直下から名前でファイルを探す。見つからなければnull */
export async function findFileId(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch,
  folderId: string,
  name: string
): Promise<string | null> {
  const q = `'${folderId}' in parents and name='${escapeDriveQueryValue(name)}' and trashed=false`;
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(
    "files(id,name)"
  )}&spaces=drive`;
  const res = await driveFetch(tokenProvider, fetchImpl, url);
  const body = (await res.json()) as DriveFileListResponse;
  return body.files?.[0]?.id ?? null;
}

/** ファイル本文をテキストとして取得する */
export async function downloadFileContent(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch,
  fileId: string
): Promise<string> {
  const res = await driveFetch(
    tokenProvider,
    fetchImpl,
    `${DRIVE_API_BASE}/files/${fileId}?alt=media`
  );
  return res.text();
}

/** 指定フォルダ配下にJSONファイルを新規作成する（multipart upload） */
export async function createJsonFile(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch,
  folderId: string,
  name: string,
  data: unknown
): Promise<string> {
  const boundary = `habitdash-${Math.random().toString(36).slice(2)}`;
  const metadata = { name, parents: [folderId], mimeType: "application/json" };
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${JSON.stringify(data)}\r\n` +
    `--${boundary}--`;

  const res = await driveFetch(
    tokenProvider,
    fetchImpl,
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id`,
    {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    }
  );
  const json = (await res.json()) as { id: string };
  return json.id;
}

/** 既存ファイルの本文だけを置き換える（名前・親フォルダは変更しない） */
export async function updateJsonFileContent(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch,
  fileId: string,
  data: unknown
): Promise<void> {
  await driveFetch(
    tokenProvider,
    fetchImpl,
    `${DRIVE_UPLOAD_BASE}/files/${fileId}?uploadType=media`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }
  );
}
