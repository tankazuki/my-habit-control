import type { DailyRecord } from "@/lib/schema";

/**
 * 記録画面（モック）の初期状態。src/lib/schema.ts の DailyRecord から
 * date を除いた形（当日1件分の記録）として型を合わせる。
 */
export type TodayRecordState = Omit<DailyRecord, "date">;

export const INITIAL_TODAY_RECORD: TodayRecordState = {
  exercise: { done: false },
  study: { done: true },
  side_business: { done: false },
  life_rhythm: { done: true },
  nutrition: { logged: false },
};
