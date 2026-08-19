"use client";

import { useState } from "react";
import { LoginStatus } from "@/components/auth/LoginStatus";
import { formatDateJa, MOCK_TODAY } from "@/lib/mock/constants";
import { INITIAL_TODAY_RECORD, type TodayRecordState } from "@/lib/mock/recordData";
import { MOCK_STREAKS } from "@/lib/mock/streaks";
import type { NutritionRecord } from "@/lib/schema";
import { ExerciseCard } from "./ExerciseCard";
import { NutritionCard } from "./NutritionCard";
import { TapCategoryCard } from "./TapCategoryCard";

type TapCategoryId = "study" | "side_business" | "life_rhythm";

type NutritionValues = Omit<NutritionRecord, "logged">;

/**
 * 要件定義§4のnutritionストリーク基準（「その日にカロリー/PFCを記録したか」）に基づき、
 * 摂取カロリー・P・F・Cのいずれか1つでも入力されていれば logged=true とする。
 * 全項目未入力（すべてundefined）であれば logged=false のまま。
 */
function computeNutritionLogged(values: NutritionValues): boolean {
  return (
    values.calories_intake !== undefined ||
    values.protein_g !== undefined ||
    values.fat_g !== undefined ||
    values.carb_g !== undefined
  );
}

/**
 * 記録画面（モック）。Drive APIへの読み書きは一切行わず、
 * コンポーネント内のstateだけで見た目・操作感を確認するための画面。
 */
export function RecordScreen() {
  const [record, setRecord] = useState<TodayRecordState>(INITIAL_TODAY_RECORD);

  const toggleTapCategory = (id: TapCategoryId) => {
    setRecord((prev) => ({
      ...prev,
      [id]: { done: !prev[id].done },
    }));
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-6">
      <div>
        <h1 className="text-lg font-semibold">今日の記録</h1>
        <p className="text-sm text-muted-foreground">{formatDateJa(MOCK_TODAY)}</p>
      </div>

      <ExerciseCard
        record={record.exercise}
        streak={MOCK_STREAKS.exercise}
        onToggleDone={() =>
          setRecord((prev) => ({ ...prev, exercise: { ...prev.exercise, done: !prev.exercise.done } }))
        }
        onSaveValues={(values) =>
          setRecord((prev) => ({ ...prev, exercise: { ...prev.exercise, ...values } }))
        }
      />

      <TapCategoryCard
        categoryId="study"
        done={record.study.done}
        streak={MOCK_STREAKS.study}
        onToggle={() => toggleTapCategory("study")}
      />

      <TapCategoryCard
        categoryId="side_business"
        done={record.side_business.done}
        streak={MOCK_STREAKS.side_business}
        onToggle={() => toggleTapCategory("side_business")}
      />

      <TapCategoryCard
        categoryId="life_rhythm"
        done={record.life_rhythm.done}
        streak={MOCK_STREAKS.life_rhythm}
        onToggle={() => toggleTapCategory("life_rhythm")}
      />

      <NutritionCard
        record={record.nutrition}
        streak={MOCK_STREAKS.nutrition}
        onSave={(values) =>
          setRecord((prev) => ({
            ...prev,
            nutrition: { logged: computeNutritionLogged(values), ...values },
          }))
        }
      />

      <div className="mt-2 flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-3">
        <p className="text-xs text-muted-foreground">アカウント</p>
        <LoginStatus />
      </div>
    </div>
  );
}
