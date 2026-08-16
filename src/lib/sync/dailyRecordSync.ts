import { readMonthlyHabitFile, writeMonthlyHabitFile } from "@/lib/drive";
import type { TokenProvider } from "@/lib/auth/types";
import type { DailyRecord, MonthlyHabitFile } from "@/lib/schema";
import { withRetry } from "./retry";

/**
 * 指定日の既存レコード（無ければundefined）を受け取り、新しいレコードを返す。
 * 呼び出し側（Phase 2のUI）が「今のレコードにこの変更を重ねた結果」を組み立てる責務を持つ。
 */
export type DailyRecordUpdater = (current: DailyRecord | undefined) => DailyRecord;

function applyUpdate(
  records: MonthlyHabitFile,
  date: string,
  updater: DailyRecordUpdater
): MonthlyHabitFile {
  const index = records.findIndex((r) => r.date === date);
  const current = index === -1 ? undefined : records[index];
  const next = updater(current);
  if (index === -1) {
    return [...records, next];
  }
  const copy = records.slice();
  copy[index] = next;
  return copy;
}

/**
 * 1件のレコード変更を「読み込み→ローカルの変更をマージ→書き込み」全体としてDriveへ反映する。
 * リトライ（withRetry）はこの関数全体を再実行する形で行われるため、
 * 再試行のたびにDriveの最新状態を読み直してからマージする（古いスナップショットの再送はしない）。
 */
export async function syncDailyRecord(
  tokenProvider: TokenProvider,
  yearMonth: string,
  date: string,
  updater: DailyRecordUpdater,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  await withRetry(async () => {
    const records = await readMonthlyHabitFile(tokenProvider, yearMonth, fetchImpl);
    const next = applyUpdate(records, date, updater);
    await writeMonthlyHabitFile(tokenProvider, yearMonth, next, fetchImpl);
  });
}
