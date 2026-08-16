import { describe, it, expect } from "vitest";
import {
  dailyRecordSchema,
  monthlyHabitFileSchema,
  monthlyGoalSchema,
  goalsFileSchema,
} from "./schema";

const validRecord = {
  date: "2026-08-16",
  exercise: {
    done: true,
    running_distance_km: 5.2,
    calories_burned: 480,
  },
  study: { done: true },
  side_business: { done: false },
  life_rhythm: { done: true },
  nutrition: {
    logged: true,
    calories_intake: 1850,
    protein_g: 110,
    fat_g: 55,
    carb_g: 210,
  },
};

describe("dailyRecordSchema", () => {
  it("requirements.md §3.1のサンプルJSONをそのままパースできる", () => {
    const result = dailyRecordSchema.safeParse(validRecord);
    expect(result.success).toBe(true);
  });

  describe("date フォーマット", () => {
    it.each([
      ["2026-8-16", "月がゼロ埋めされていない"],
      ["2026/08/16", "区切り文字がスラッシュ"],
      ["16-08-2026", "順序が逆"],
      ["2026-08", "日が欠落"],
      ["", "空文字"],
    ])("不正な日付 %s (%s) は弾かれる", (badDate) => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        date: badDate,
      });
      expect(result.success).toBe(false);
    });

    it("存在しない月(2026-13-01)は弾かれる", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        date: "2026-13-01",
      });
      expect(result.success).toBe(false);
    });

    it("正しいYYYY-MM-DD形式は通る", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        date: "2026-01-01",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("数値項目のバリデーション", () => {
    it("走行距離が負数だと弾かれる", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        exercise: { ...validRecord.exercise, running_distance_km: -1 },
      });
      expect(result.success).toBe(false);
    });

    it("消費カロリーが負数だと弾かれる", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        exercise: { ...validRecord.exercise, calories_burned: -100 },
      });
      expect(result.success).toBe(false);
    });

    it.each(["protein_g", "fat_g", "carb_g", "calories_intake"] as const)(
      "nutrition.%s が負数だと弾かれる",
      (field) => {
        const result = dailyRecordSchema.safeParse({
          ...validRecord,
          nutrition: { ...validRecord.nutrition, [field]: -1 },
        });
        expect(result.success).toBe(false);
      }
    );

    it("走行距離・消費カロリーが未入力(undefined)でも通る", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        exercise: { done: true },
      });
      expect(result.success).toBe(true);
    });

    it("PFC・摂取カロリーが未入力(undefined)でも通る(loggedのみでOK)", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        nutrition: { logged: true },
      });
      expect(result.success).toBe(true);
    });

    it("0は許容される(負数ではないため)", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        exercise: { done: true, running_distance_km: 0, calories_burned: 0 },
      });
      expect(result.success).toBe(true);
    });
  });

  describe("必須フィールド欠落", () => {
    it("exerciseオブジェクトごと欠落するとZodErrorが出る", () => {
      const rest: Record<string, unknown> = { ...validRecord };
      delete rest.exercise;
      const result = dailyRecordSchema.safeParse(rest);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((i) => i.path[0] === "exercise")).toBe(
          true
        );
      }
    });

    it("nutritionオブジェクトごと欠落するとZodErrorが出る", () => {
      const rest: Record<string, unknown> = { ...validRecord };
      delete rest.nutrition;
      const result = dailyRecordSchema.safeParse(rest);
      expect(result.success).toBe(false);
    });

    it("exercise.doneが欠落するとZodErrorが出る", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        exercise: { running_distance_km: 5 },
      });
      expect(result.success).toBe(false);
    });

    it("nutrition.loggedが欠落するとZodErrorが出る", () => {
      const result = dailyRecordSchema.safeParse({
        ...validRecord,
        nutrition: { calories_intake: 1800 },
      });
      expect(result.success).toBe(false);
    });

    it.each(["study", "side_business", "life_rhythm"] as const)(
      "%s オブジェクトごと欠落するとZodErrorが出る",
      (field) => {
        const rest = { ...validRecord };
        delete (rest as Record<string, unknown>)[field];
        const result = dailyRecordSchema.safeParse(rest);
        expect(result.success).toBe(false);
      }
    );
  });
});

describe("monthlyHabitFileSchema", () => {
  it("空配列(月初でまだ記録がない状態)を通す", () => {
    const result = monthlyHabitFileSchema.safeParse([]);
    expect(result.success).toBe(true);
  });

  it("正常な日次レコードの配列を通す", () => {
    const result = monthlyHabitFileSchema.safeParse([validRecord]);
    expect(result.success).toBe(true);
  });

  it("配列内に不正なレコードが混ざると弾かれる", () => {
    const result = monthlyHabitFileSchema.safeParse([
      validRecord,
      { ...validRecord, date: "invalid-date" },
    ]);
    expect(result.success).toBe(false);
  });
});

describe("monthlyGoalSchema / goalsFileSchema", () => {
  it("requirements.md §3.2のサンプルJSONをそのままパースできる", () => {
    const result = goalsFileSchema.safeParse({
      "2026-08": { running_distance_goal_km: 80 },
      "2026-09": { running_distance_goal_km: 90 },
    });
    expect(result.success).toBe(true);
  });

  it("空オブジェクト(目標未設定)を通す", () => {
    const result = goalsFileSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it.each([
    ["2026-8", "月がゼロ埋めされていない"],
    ["2026/08", "区切り文字がスラッシュ"],
    ["26-08", "年が4桁でない"],
  ])("不正なキー %s (%s) は弾かれる", (badKey) => {
    const result = goalsFileSchema.safeParse({
      [badKey]: { running_distance_goal_km: 80 },
    });
    expect(result.success).toBe(false);
  });

  it("存在しない月キー(2026-13)は弾かれる", () => {
    const result = goalsFileSchema.safeParse({
      "2026-13": { running_distance_goal_km: 80 },
    });
    expect(result.success).toBe(false);
  });

  it("目標値が負数だと弾かれる", () => {
    const result = monthlyGoalSchema.safeParse({
      running_distance_goal_km: -10,
    });
    expect(result.success).toBe(false);
  });

  it("目標値が0でも通る", () => {
    const result = monthlyGoalSchema.safeParse({
      running_distance_goal_km: 0,
    });
    expect(result.success).toBe(true);
  });

  it("running_distance_goal_kmが欠落するとZodErrorが出る", () => {
    const result = monthlyGoalSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
