import type { CategoryId } from "@/lib/categories";

/**
 * カテゴリ別ストリーク（🔥N日）のダミー値。
 * 実際の計算は Phase 3 で src/lib/stats/ に実装する（本モックでは扱わない）。
 */
export const MOCK_STREAKS: Readonly<Record<CategoryId, number>> = {
  exercise: 12,
  study: 5,
  side_business: 3,
  life_rhythm: 21,
  nutrition: 8,
};
