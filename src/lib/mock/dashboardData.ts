import type { CategoryId } from "@/lib/categories";
import { MOCK_TODAY, seededBool } from "./constants";

export interface HeatmapDay {
  date: string;
  done: boolean;
}

const HEATMAP_DAYS = 35;

/** カテゴリごとの発生確率（ダミーデータの「それっぽさ」調整用） */
const HEATMAP_PROBABILITY: Record<CategoryId, number> = {
  exercise: 0.6,
  study: 0.5,
  side_business: 0.35,
  life_rhythm: 0.75,
  nutrition: 0.8,
};

function generateHeatmapDays(categoryId: CategoryId): HeatmapDay[] {
  const [y, m, d] = MOCK_TODAY.split("-").map(Number);
  const endUtc = Date.UTC(y, m - 1, d);
  const days: HeatmapDay[] = [];
  for (let i = HEATMAP_DAYS - 1; i >= 0; i -= 1) {
    const t = new Date(endUtc - i * 24 * 60 * 60 * 1000);
    const dateStr = t.toISOString().slice(0, 10);
    days.push({
      date: dateStr,
      done: seededBool(categoryId, i, HEATMAP_PROBABILITY[categoryId]),
    });
  }
  return days;
}

/** カテゴリ別ヒートマップ（直近35日）のダミーデータ */
export const MOCK_HEATMAP: Readonly<Record<CategoryId, HeatmapDay[]>> = {
  exercise: generateHeatmapDays("exercise"),
  study: generateHeatmapDays("study"),
  side_business: generateHeatmapDays("side_business"),
  life_rhythm: generateHeatmapDays("life_rhythm"),
  nutrition: generateHeatmapDays("nutrition"),
};

/** 走行距離の月間目標・実績のダミーデータ（要件定義 §3.2, §5 参照） */
export const MOCK_RUNNING_GOAL_KM = 80;
export const MOCK_RUNNING_ACTUAL_KM = 52.4;

/** 今日のPFC内訳のダミーデータ */
export const MOCK_TODAY_PFC = {
  calories_intake: 1850,
  protein_g: 110,
  fat_g: 55,
  carb_g: 210,
} as const;

export interface DailyPfc {
  date: string;
  protein_g: number;
  fat_g: number;
  carb_g: number;
}

/** 週間PFC推移のダミーデータ（直近7日、日別グラム数） */
export const MOCK_WEEKLY_PFC: readonly DailyPfc[] = [
  { date: "2026-08-13", protein_g: 95, fat_g: 60, carb_g: 230 },
  { date: "2026-08-14", protein_g: 102, fat_g: 58, carb_g: 220 },
  { date: "2026-08-15", protein_g: 88, fat_g: 65, carb_g: 245 },
  { date: "2026-08-16", protein_g: 115, fat_g: 50, carb_g: 200 },
  { date: "2026-08-17", protein_g: 98, fat_g: 62, carb_g: 215 },
  { date: "2026-08-18", protein_g: 105, fat_g: 57, carb_g: 205 },
  { date: "2026-08-19", protein_g: 110, fat_g: 55, carb_g: 210 },
];

export const MOCK_WEEKLY_SUMMARY =
  "今週は運動5日/7日、資格学習4日/7日で好調です。食事の記録は6日/7日でした。";

export const MOCK_MONTHLY_SUMMARY =
  "8月の走行距離は52.4km（目標80km中、達成率66%）。生活リズムの記録率は90%です。";
