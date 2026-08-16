import {
  goalsFileSchema,
  monthlyHabitFileSchema,
  type GoalsFile,
  type MonthlyHabitFile,
} from "@/lib/schema";
import type { TokenProvider } from "@/lib/auth/types";
import { ensureHabitsFolder } from "./folder";
import { createJsonFile, downloadFileContent, findFileId, updateJsonFileContent } from "./files";

const GOALS_FILE_NAME = "goals.json";

function monthlyFileName(yearMonth: string): string {
  return `${yearMonth}.json`;
}

async function writeJsonFile(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch,
  folderId: string,
  fileName: string,
  data: unknown
): Promise<void> {
  const fileId = await findFileId(tokenProvider, fetchImpl, folderId, fileName);
  if (fileId) {
    await updateJsonFileContent(tokenProvider, fetchImpl, fileId, data);
  } else {
    await createJsonFile(tokenProvider, fetchImpl, folderId, fileName, data);
  }
}

/** habits/{yearMonth}.json を読み込む。ファイルが存在しなければ空配列を返す。 */
export async function readMonthlyHabitFile(
  tokenProvider: TokenProvider,
  yearMonth: string,
  fetchImpl: typeof fetch = fetch
): Promise<MonthlyHabitFile> {
  const folderId = await ensureHabitsFolder(tokenProvider, fetchImpl);
  const fileId = await findFileId(tokenProvider, fetchImpl, folderId, monthlyFileName(yearMonth));
  if (!fileId) return [];
  const text = await downloadFileContent(tokenProvider, fetchImpl, fileId);
  return monthlyHabitFileSchema.parse(JSON.parse(text));
}

/** habits/{yearMonth}.json を書き込む（存在すれば更新、なければ新規作成）。書き込み前にZodで検証する。 */
export async function writeMonthlyHabitFile(
  tokenProvider: TokenProvider,
  yearMonth: string,
  records: MonthlyHabitFile,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const validated = monthlyHabitFileSchema.parse(records);
  const folderId = await ensureHabitsFolder(tokenProvider, fetchImpl);
  await writeJsonFile(tokenProvider, fetchImpl, folderId, monthlyFileName(yearMonth), validated);
}

/** habits/goals.json を読み込む。ファイルが存在しなければ空オブジェクトを返す。 */
export async function readGoalsFile(
  tokenProvider: TokenProvider,
  fetchImpl: typeof fetch = fetch
): Promise<GoalsFile> {
  const folderId = await ensureHabitsFolder(tokenProvider, fetchImpl);
  const fileId = await findFileId(tokenProvider, fetchImpl, folderId, GOALS_FILE_NAME);
  if (!fileId) return {};
  const text = await downloadFileContent(tokenProvider, fetchImpl, fileId);
  return goalsFileSchema.parse(JSON.parse(text));
}

/** habits/goals.json を書き込む（存在すれば更新、なければ新規作成）。書き込み前にZodで検証する。 */
export async function writeGoalsFile(
  tokenProvider: TokenProvider,
  goals: GoalsFile,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const validated = goalsFileSchema.parse(goals);
  const folderId = await ensureHabitsFolder(tokenProvider, fetchImpl);
  await writeJsonFile(tokenProvider, fetchImpl, folderId, GOALS_FILE_NAME, validated);
}
