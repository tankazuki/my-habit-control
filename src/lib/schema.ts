import { z } from "zod";

/**
 * データモデルの正。docs/requirements.md §3, §4, §5 準拠。
 * ストリーク判定に使う done/logged フラグと、実測値（数値項目）は
 * ネストしたオブジェクト内で明確に分離する。
 */

const dateStringSchema = z
  .string()
  .regex(
    /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
    "date must be in YYYY-MM-DD format"
  );

const yearMonthStringSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "key must be in YYYY-MM format");

export const exerciseRecordSchema = z.object({
  done: z.boolean(),
  running_distance_km: z.number().min(0).optional(),
  calories_burned: z.number().min(0).optional(),
});

export const studyRecordSchema = z.object({
  done: z.boolean(),
});

export const sideBusinessRecordSchema = z.object({
  done: z.boolean(),
});

export const lifeRhythmRecordSchema = z.object({
  done: z.boolean(),
});

export const nutritionRecordSchema = z.object({
  logged: z.boolean(),
  calories_intake: z.number().min(0).optional(),
  protein_g: z.number().min(0).optional(),
  fat_g: z.number().min(0).optional(),
  carb_g: z.number().min(0).optional(),
});

export const dailyRecordSchema = z.object({
  date: dateStringSchema,
  exercise: exerciseRecordSchema,
  study: studyRecordSchema,
  side_business: sideBusinessRecordSchema,
  life_rhythm: lifeRhythmRecordSchema,
  nutrition: nutritionRecordSchema,
});

/**
 * 月次ファイル（例: habits/2026-08.json）の全体。
 * 楽観的更新+リトライの書き込み方式上、同一dateのレコードが重複混入しうるため
 * ここで一意性を検証する（重複排除自体は src/lib/drive/ の書き込み層の責務）。
 */
export const monthlyHabitFileSchema = z
  .array(dailyRecordSchema)
  .refine(
    (records) => new Set(records.map((r) => r.date)).size === records.length,
    { message: "date must be unique within a monthly file" }
  );

export const monthlyGoalSchema = z.object({
  running_distance_goal_km: z.number().min(0),
});

/** goals.json 全体。キーは "YYYY-MM" */
export const goalsFileSchema = z.record(yearMonthStringSchema, monthlyGoalSchema);

export type ExerciseRecord = z.infer<typeof exerciseRecordSchema>;
export type StudyRecord = z.infer<typeof studyRecordSchema>;
export type SideBusinessRecord = z.infer<typeof sideBusinessRecordSchema>;
export type LifeRhythmRecord = z.infer<typeof lifeRhythmRecordSchema>;
export type NutritionRecord = z.infer<typeof nutritionRecordSchema>;
export type DailyRecord = z.infer<typeof dailyRecordSchema>;
export type MonthlyHabitFile = z.infer<typeof monthlyHabitFileSchema>;
export type MonthlyGoal = z.infer<typeof monthlyGoalSchema>;
/** 月ごとに任意設定のため、未設定月キーへのアクセスは型レベルでundefinedチェックを強制する */
export type GoalsFile = Partial<z.infer<typeof goalsFileSchema>>;
