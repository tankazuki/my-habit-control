import {
  Dumbbell,
  GraduationCap,
  Laptop,
  Moon,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { DailyRecord } from "./schema";

/**
 * カテゴリID。src/lib/schema.ts の DailyRecord から導出し、
 * フィールド名の変更が型エラーとして伝播するようにする。
 */
export type CategoryId = keyof Omit<DailyRecord, "date">;

/**
 * 記録方式（要件定義 §2 参照）。
 * - tap: ワンタップ(済/未)のみ
 * - value: 個別数値入力のみ
 * - tap_and_value: ワンタップ(済/未) + 個別数値入力の併用（運動のみ）
 */
export type RecordingMode = "tap" | "value" | "tap_and_value";

export interface CategoryColor {
  /** CSS変数名（globals.css で定義） */
  cssVar: string;
  /** style属性等でそのまま使える色値。Rechartsのfill/strokeにも利用可 */
  value: string;
  /** 背景色ユーティリティクラス */
  bg: string;
  /** 淡色背景（カード等の下地用） */
  bgSoft: string;
  /** 文字色ユーティリティクラス */
  text: string;
  /** ボーダー色ユーティリティクラス */
  border: string;
  /** フォーカスリング色ユーティリティクラス */
  ring: string;
}

export interface CategoryDefinition {
  id: CategoryId;
  /** 表示名（日本語） */
  label: string;
  recordingMode: RecordingMode;
  icon: LucideIcon;
  color: CategoryColor;
}

export const CATEGORIES: readonly CategoryDefinition[] = [
  {
    id: "exercise",
    label: "運動・フィットネス",
    recordingMode: "tap_and_value",
    icon: Dumbbell,
    color: {
      cssVar: "--category-exercise",
      value: "var(--category-exercise)",
      bg: "bg-category-exercise",
      bgSoft: "bg-category-exercise/10",
      text: "text-category-exercise",
      border: "border-category-exercise",
      ring: "ring-category-exercise",
    },
  },
  {
    id: "study",
    label: "資格学習",
    recordingMode: "tap",
    icon: GraduationCap,
    color: {
      cssVar: "--category-study",
      value: "var(--category-study)",
      bg: "bg-category-study",
      bgSoft: "bg-category-study/10",
      text: "text-category-study",
      border: "border-category-study",
      ring: "ring-category-study",
    },
  },
  {
    id: "side_business",
    label: "ブログ・副業",
    recordingMode: "tap",
    icon: Laptop,
    color: {
      cssVar: "--category-side-business",
      value: "var(--category-side-business)",
      bg: "bg-category-side-business",
      bgSoft: "bg-category-side-business/10",
      text: "text-category-side-business",
      border: "border-category-side-business",
      ring: "ring-category-side-business",
    },
  },
  {
    id: "life_rhythm",
    label: "生活リズム・メンタル",
    recordingMode: "tap",
    icon: Moon,
    color: {
      cssVar: "--category-life-rhythm",
      value: "var(--category-life-rhythm)",
      bg: "bg-category-life-rhythm",
      bgSoft: "bg-category-life-rhythm/10",
      text: "text-category-life-rhythm",
      border: "border-category-life-rhythm",
      ring: "ring-category-life-rhythm",
    },
  },
  {
    id: "nutrition",
    label: "食事・栄養",
    recordingMode: "value",
    icon: Utensils,
    color: {
      cssVar: "--category-nutrition",
      value: "var(--category-nutrition)",
      bg: "bg-category-nutrition",
      bgSoft: "bg-category-nutrition/10",
      text: "text-category-nutrition",
      border: "border-category-nutrition",
      ring: "ring-category-nutrition",
    },
  },
] as const;

export const CATEGORY_MAP: Readonly<Record<CategoryId, CategoryDefinition>> =
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
    CategoryId,
    CategoryDefinition
  >;

export function getCategory(id: CategoryId): CategoryDefinition {
  return CATEGORY_MAP[id];
}

/** PFC（たんぱく質/脂質/炭水化物）1項目分の配色定義。 */
export interface PfcColorDefinition {
  /** CSS変数名（globals.css で定義） */
  cssVar: string;
  /** style属性等でそのまま使える色値。Rechartsのfill/strokeにも利用可 */
  value: string;
}

/**
 * PFCグラフ（ドーナツ・積み上げ棒）専用の配色。
 * 「食事・栄養」カテゴリ（--category-nutrition）の色相に近い3色をP/F/C用に割り当てる。
 * 汎用の --chart-1〜5（無彩色）は他画面にも波及するため使わず、ここで一元管理する。
 */
export const PFC_COLORS: Readonly<Record<"protein" | "fat" | "carb", PfcColorDefinition>> = {
  protein: { cssVar: "--pfc-protein", value: "var(--pfc-protein)" },
  fat: { cssVar: "--pfc-fat", value: "var(--pfc-fat)" },
  carb: { cssVar: "--pfc-carb", value: "var(--pfc-carb)" },
};
